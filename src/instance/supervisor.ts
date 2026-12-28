import {
  LEASE_TTL_MS,
  type InstanceMode,
  type LeaseRequest,
  type LeaseResponse,
} from "./lease-store.js";

export type GatewayState = "standby" | "connecting" | "leader" | "draining";

export interface GatewayStatus {
  /**
   * The mode this process uses when requesting the lease.
   */
  mode: InstanceMode;
  /**
   * The current Discord connection state.
   */
  gateway: GatewayState;
}

export interface LeaseClient {
  /**
   * Requests the lease for this instance.
   *
   * @param request the instance requesting the lease
   * @return the coordinator's lease response
   */
  acquire(request: LeaseRequest): Promise<LeaseResponse>;
  /**
   * Extends the lease for this instance.
   *
   * @param request the instance renewing the lease
   * @return the coordinator's lease response
   */
  renew(request: LeaseRequest): Promise<LeaseResponse>;
  /**
   * Releases the lease or cancels a pending takeover.
   *
   * @param request the instance giving up its claim
   */
  release(request: LeaseRequest): Promise<void>;
}

export interface ManagedDiscordClient {
  /**
   * Connects the client to Discord.
   *
   * @param token the Discord bot token
   */
  login(token: string): Promise<unknown>;
  /**
   * Disconnects the client from Discord.
   */
  destroy(): Promise<void>;
}

export interface DiscordClientRuntimeOptions {
  /**
   * Whether the client should handle new Discord events.
   */
  isActive: () => boolean;
  /**
   * Tracks an async event handler until it settles.
   */
  track: <T>(work: () => Promise<T>) => Promise<T>;
}

export type CreateDiscordClient = (
  options: DiscordClientRuntimeOptions,
) => Promise<ManagedDiscordClient>;

export interface InstanceSupervisorOptions {
  /**
   * The client used to acquire and renew the lease.
   */
  leaseClient: LeaseClient;
  /**
   * The mode this process requests the lease with.
   */
  mode: InstanceMode;
  /**
   * The unique id for this bot process.
   */
  instanceId: string;
  /**
   * The Discord bot token used to log in.
   */
  token: string;
  /**
   * Creates a Discord client when this process becomes leader.
   */
  createClient: CreateDiscordClient;
  /**
   * How often to poll the coordinator while standing by.
   */
  pollIntervalMs?: number;
  /**
   * How often to renew the lease while connected.
   */
  renewIntervalMs?: number;
  /**
   * How long a lease stays valid without a successful renewal.
   */
  leaseTtlMs?: number;
  /**
   * How long to wait for in-flight event handlers during handoff.
   */
  drainTimeoutMs?: number;
  /**
   * An optional clock for tests.
   */
  now?: () => number;
  /**
   * The logger used for state changes and failures.
   */
  logger?: Pick<Console, "log" | "error">;
}

/**
 * The default standby polling interval in milliseconds.
 */
const DEFAULT_POLL_INTERVAL_MS = 2_000;

/**
 * The default lease renewal interval in milliseconds.
 */
const DEFAULT_RENEW_INTERVAL_MS = 5_000;

/**
 * The default handler drain timeout in milliseconds.
 */
const DEFAULT_DRAIN_TIMEOUT_MS = 10_000;

/**
 * Owns the Discord connection for a single instance.
 */
export class InstanceSupervisor {
  private running = false;
  private accepting = false;
  private state: GatewayState = "standby";
  private loopPromise: Promise<void> | null = null;
  private pendingHandlers = 0;
  private drainWaiters: Array<() => void> = [];
  private wakeWait: (() => void) | null = null;
  private lastConfirmedAt = 0;

  private readonly leaseClient: LeaseClient;
  private readonly mode: InstanceMode;
  private readonly request: LeaseRequest;
  private readonly token: string;
  private readonly createClient: CreateDiscordClient;
  private readonly pollIntervalMs: number;
  private readonly renewIntervalMs: number;
  private readonly leaseTtlMs: number;
  private readonly drainTimeoutMs: number;
  private readonly now: () => number;
  private readonly logger: Pick<Console, "log" | "error">;

  /**
   * Creates a supervisor for one bot process.
   *
   * @param options the lease client, Discord client factory and timings
   */
  constructor(options: InstanceSupervisorOptions) {
    this.leaseClient = options.leaseClient;
    this.mode = options.mode;
    this.request = {
      instanceId: options.instanceId,
      mode: options.mode,
    };
    this.token = options.token;
    this.createClient = options.createClient;
    this.pollIntervalMs = options.pollIntervalMs ?? DEFAULT_POLL_INTERVAL_MS;
    this.renewIntervalMs = options.renewIntervalMs ?? DEFAULT_RENEW_INTERVAL_MS;
    this.leaseTtlMs = options.leaseTtlMs ?? LEASE_TTL_MS;
    this.drainTimeoutMs = options.drainTimeoutMs ?? DEFAULT_DRAIN_TIMEOUT_MS;
    this.now = options.now ?? Date.now;
    this.logger = options.logger ?? console;
  }

  /**
   * Starts the lease loop without blocking.
   */
  start(): void {
    if (this.running) {
      return;
    }
    this.running = true;
    this.loopPromise = this.run();
  }

  /**
   * Stops the lease loop, disconnects Discord and releases the lease.
   */
  async stop(): Promise<void> {
    if (!this.running && !this.loopPromise) {
      return;
    }
    this.running = false;
    this.wakeWait?.();
    const loop = this.loopPromise;
    this.loopPromise = null;
    if (loop) {
      await loop;
    }
  }

  /**
   * Returns the current lease and gateway state.
   *
   * @return the instance mode and gateway state
   */
  getStatus(): GatewayStatus {
    return { mode: this.mode, gateway: this.state };
  }

  /**
   * Runs the acquire, lead and stand-by loop until stopped.
   */
  private async run(): Promise<void> {
    while (this.running) {
      try {
        const response = await this.leaseClient.acquire(this.request);
        if (!this.running) {
          break;
        }
        if (response.status === "leader") {
          this.lastConfirmedAt = this.now();
          await this.lead();
          continue;
        }
        this.setState("standby");
      } catch (error) {
        this.logError("Lease request failed", error);
        this.setState("standby");
      }

      if (this.running) {
        await this.wait(this.pollIntervalMs);
      }
    }
  }

  /**
   * Connects Discord while leading and renews the lease until revoked.
   */
  private async lead(): Promise<void> {
    let client: ManagedDiscordClient | null = null;
    try {
      client = await this.createClient({
        isActive: () => this.accepting,
        track: (work) => this.trackWork(work),
      });
      this.accepting = true;
      this.setState("connecting");
      await client.login(this.token);
      if (!this.running) {
        return;
      }

      this.setState("leader");
      while (this.running) {
        await this.wait(this.renewIntervalMs);
        if (!this.running) {
          break;
        }

        let response: LeaseResponse;
        try {
          response = await this.leaseClient.renew(this.request);
        } catch (error) {
          this.logError("Lease renewal failed", error);
          if (this.now() - this.lastConfirmedAt >= this.leaseTtlMs) {
            break;
          }
          continue;
        }

        if (response.status === "leader") {
          this.lastConfirmedAt = this.now();
          continue;
        }
        break;
      }
    } catch (error) {
      this.logError("Discord connection failed", error);
    } finally {
      if (client) {
        await this.disconnectClient(client);
      } else {
        await this.releaseLease();
      }
    }
  }

  /**
   * Stops event handling, drains handlers, disconnects Discord and releases.
   *
   * @param client the connected Discord client
   */
  private async disconnectClient(client: ManagedDiscordClient): Promise<void> {
    this.accepting = false;
    this.setState("draining");

    try {
      await client.destroy();
    } catch (error) {
      this.logError("Discord disconnect failed", error);
    }

    await this.drainHandlers();
    await this.releaseLease();
    this.setState("standby");
  }

  /**
   * Releases the lease and logs any coordinator failure.
   */
  private async releaseLease(): Promise<void> {
    try {
      await this.leaseClient.release(this.request);
    } catch (error) {
      this.logError("Lease release failed", error);
    }
  }

  /**
   * Runs an event handler and tracks it until it settles.
   *
   * @param work the async event handler
   * @return the handler result
   */
  private trackWork<T>(work: () => Promise<T>): Promise<T> {
    this.pendingHandlers += 1;
    const result = Promise.resolve().then(work);
    const done = (): void => {
      this.pendingHandlers -= 1;
      if (this.pendingHandlers === 0) {
        const waiters = this.drainWaiters.splice(0);
        for (const waiter of waiters) {
          waiter();
        }
      }
    };
    result.then(done, done);
    return result;
  }

  /**
   * Waits for in-flight event handlers to settle.
   */
  private async drainHandlers(): Promise<void> {
    if (this.pendingHandlers === 0) {
      return;
    }
    // shortcut: a handler that outlives the drain timeout can still finish after the lease is released; add cancellation if handlers become long-running.
    await new Promise<void>((resolve) => {
      const onEmpty = (): void => {
        clearTimeout(timer);
        resolve();
      };
      const timer = setTimeout(() => {
        this.drainWaiters = this.drainWaiters.filter(
          (waiter) => waiter !== onEmpty,
        );
        resolve();
      }, this.drainTimeoutMs);
      this.drainWaiters.push(onEmpty);
    });
  }

  /**
   * Waits for an interval or until the supervisor wakes it.
   *
   * @param ms the wait duration in milliseconds
   */
  private wait(ms: number): Promise<void> {
    return new Promise<void>((resolve) => {
      const timer = setTimeout(() => {
        this.wakeWait = null;
        resolve();
      }, ms);
      this.wakeWait = () => {
        clearTimeout(timer);
        this.wakeWait = null;
        resolve();
      };
    });
  }

  /**
   * Updates and logs the gateway state.
   *
   * @param state the new gateway state
   */
  private setState(state: GatewayState): void {
    if (this.state === state) {
      return;
    }
    this.state = state;
    this.logger.log(`Gateway ${this.mode}: ${state}`);
  }

  /**
   * Logs an error with its message.
   *
   * @param message the context for the failure
   * @param error the caught failure
   */
  private logError(message: string, error: unknown): void {
    const detail = error instanceof Error ? error.message : String(error);
    this.logger.error(`${message}: ${detail}`);
  }
}
