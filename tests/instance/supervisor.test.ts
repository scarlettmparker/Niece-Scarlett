import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { FastifyInstance } from "fastify";
import { afterEach, describe, expect, it } from "vitest";
import { buildCoordinatorApp } from "~/instance/coordinator-app.js";
import { CoordinatorClient } from "~/instance/coordinator-client.js";
import type {
  DiscordClientRuntimeOptions,
  LeaseClient,
  ManagedDiscordClient,
} from "~/instance/supervisor.js";
import {
  InstanceSupervisor,
  type CreateDiscordClient,
} from "~/instance/supervisor.js";
import { LeaseStore } from "~/instance/lease-store.js";

interface DiscordState {
  /**
   * The number of currently connected fake clients.
   */
  active: number;
  /**
   * The highest number of simultaneous fake connections.
   */
  maxActive: number;
  /**
   * The number of successful fake logins.
   */
  connects: number;
}

const tempDirs: string[] = [];
const apps: FastifyInstance[] = [];
const supervisors: InstanceSupervisor[] = [];

/**
 * Waits until a condition is true or fails after a timeout.
 *
 * @param condition the condition to poll
 * @param timeoutMs the maximum wait in milliseconds
 */
async function waitFor(
  condition: () => boolean,
  timeoutMs = 1_000,
): Promise<void> {
  const startedAt = Date.now();
  while (!condition()) {
    if (Date.now() - startedAt > timeoutMs) {
      throw new Error("Timed out waiting for condition");
    }
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}

/**
 * Creates the shared state for fake Discord clients.
 *
 * @return the mutable connection counters
 */
function makeDiscordState(): DiscordState {
  return { active: 0, maxActive: 0, connects: 0 };
}

/**
 * Creates a fake Discord client that records connections.
 */
class FakeDiscordClient implements ManagedDiscordClient {
  private connected = false;

  /**
   * Creates a fake client backed by shared counters.
   *
   * @param state the shared connection counters
   */
  constructor(private readonly state: DiscordState) {}

  /**
   * Records a fake Discord connection.
   */
  async login(): Promise<void> {
    this.connected = true;
    this.state.active += 1;
    this.state.connects += 1;
    this.state.maxActive = Math.max(this.state.maxActive, this.state.active);
  }

  /**
   * Records a fake Discord disconnect.
   */
  async destroy(): Promise<void> {
    if (!this.connected) {
      return;
    }
    this.connected = false;
    this.state.active -= 1;
  }
}

/**
 * Builds a client factory for fake Discord connections.
 *
 * @param state the shared connection counters
 * @param onOptions optional callback that captures the runtime options
 * @return the client factory
 */
function makeClientFactory(
  state: DiscordState,
  onOptions?: (options: DiscordClientRuntimeOptions) => void,
): CreateDiscordClient {
  return async (options) => {
    onOptions?.(options);
    return new FakeDiscordClient(state);
  };
}

/**
 * Starts a real coordinator app with a temporary lease store.
 *
 * @return the app and its client URL
 */
async function startCoordinator(): Promise<{
  app: FastifyInstance;
  baseUrl: string;
}> {
  const dir = mkdtempSync(join(tmpdir(), "ns-supervisor-"));
  tempDirs.push(dir);
  const store = new LeaseStore({
    filePath: join(dir, "lease.json"),
    ttlMs: 500,
  });
  const app = buildCoordinatorApp({ token: "secret", store });
  const baseUrl = await app.listen({ host: "127.0.0.1", port: 0 });
  apps.push(app);
  return { app, baseUrl };
}

/**
 * Creates and tracks a supervisor for cleanup.
 *
 * @param options the supervisor options
 * @return the created supervisor
 */
function makeSupervisor(
  options: ConstructorParameters<typeof InstanceSupervisor>[0],
): InstanceSupervisor {
  const supervisor = new InstanceSupervisor(options);
  supervisors.push(supervisor);
  return supervisor;
}

/**
 * Implements a lease client for coordinator failure tests.
 */
class ToggleLeaseClient implements LeaseClient {
  available = true;
  releases = 0;

  /**
   * Grants the lease while the fake coordinator is available.
   *
   * @param request the instance requesting the lease
   * @return the lease response
   */
  async acquire(request: { instanceId: string; mode: "prod" | "dev" }) {
    if (!this.available) {
      throw new Error("coordinator unavailable");
    }
    return { status: "leader" as const, instanceId: request.instanceId };
  }

  /**
   * Renews the lease while the fake coordinator is available.
   *
   * @return the lease response
   */
  async renew() {
    if (!this.available) {
      throw new Error("coordinator unavailable");
    }
    return { status: "leader" as const };
  }

  /**
   * Records a lease release.
   */
  async release(): Promise<void> {
    this.releases += 1;
  }
}

afterEach(async () => {
  for (const supervisor of supervisors.splice(0)) {
    await supervisor.stop();
  }
  for (const app of apps.splice(0)) {
    await app.close();
  }
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

describe("InstanceSupervisor", () => {
  it("keeps one Discord connection while dev takes over and prod resumes", async () => {
    const { baseUrl } = await startCoordinator();
    const leaseClient = new CoordinatorClient({ baseUrl, token: "secret" });
    const state = makeDiscordState();
    const createClient = makeClientFactory(state);
    const timings = {
      pollIntervalMs: 5,
      renewIntervalMs: 5,
      leaseTtlMs: 200,
      logger: { log: () => {}, error: () => {} },
    };
    const prod = makeSupervisor({
      leaseClient,
      mode: "prod",
      instanceId: "vps",
      token: "bot-token",
      createClient,
      ...timings,
    });
    const dev = makeSupervisor({
      leaseClient,
      mode: "dev",
      instanceId: "laptop",
      token: "bot-token",
      createClient,
      ...timings,
    });

    prod.start();
    await waitFor(
      () => prod.getStatus().gateway === "leader" && state.active === 1,
    );

    dev.start();
    await waitFor(
      () =>
        dev.getStatus().gateway === "leader" &&
        prod.getStatus().gateway === "standby" &&
        state.active === 1,
    );
    expect(state.maxActive).toBe(1);

    await dev.stop();
    await waitFor(
      () => prod.getStatus().gateway === "leader" && state.active === 1,
    );
    expect(state.maxActive).toBe(1);
  });

  it("drains in-flight handlers before releasing the lease", async () => {
    const { baseUrl } = await startCoordinator();
    const leaseClient = new CoordinatorClient({ baseUrl, token: "secret" });
    const state = makeDiscordState();
    const capture: { runtime: DiscordClientRuntimeOptions | null } = {
      runtime: null,
    };
    const createClient = makeClientFactory(state, (options) => {
      capture.runtime = options;
    });
    const timings = {
      pollIntervalMs: 5,
      renewIntervalMs: 5,
      leaseTtlMs: 200,
      logger: { log: () => {}, error: () => {} },
    };
    const prod = makeSupervisor({
      leaseClient,
      mode: "prod",
      instanceId: "vps",
      token: "bot-token",
      createClient,
      ...timings,
    });
    const dev = makeSupervisor({
      leaseClient,
      mode: "dev",
      instanceId: "laptop",
      token: "bot-token",
      createClient,
      ...timings,
    });

    prod.start();
    await waitFor(() => prod.getStatus().gateway === "leader");
    const runtime = capture.runtime;
    if (!runtime) {
      throw new Error("Fake client options were not captured");
    }

    let finishHandler: (() => void) | undefined;
    const handler = new Promise<void>((resolve) => {
      finishHandler = resolve;
    });
    const tracked = runtime.track(() => handler);

    dev.start();
    await waitFor(() => prod.getStatus().gateway === "draining");
    await new Promise((resolve) => setTimeout(resolve, 30));

    expect(dev.getStatus().gateway).toBe("standby");
    expect(state.connects).toBe(1);

    finishHandler?.();
    await tracked;
    await waitFor(
      () =>
        dev.getStatus().gateway === "leader" && state.active === 1,
    );
    expect(state.maxActive).toBe(1);
  });

  it("disconnects when renewals fail past the lease lifetime", async () => {
    const leaseClient = new ToggleLeaseClient();
    const state = makeDiscordState();
    const supervisor = makeSupervisor({
      leaseClient,
      mode: "prod",
      instanceId: "vps",
      token: "bot-token",
      createClient: makeClientFactory(state),
      pollIntervalMs: 5,
      renewIntervalMs: 5,
      leaseTtlMs: 40,
      logger: { log: () => {}, error: () => {} },
    });

    supervisor.start();
    await waitFor(() => supervisor.getStatus().gateway === "leader");
    leaseClient.available = false;
    await waitFor(
      () =>
        supervisor.getStatus().gateway === "standby" && state.active === 0,
    );
    expect(leaseClient.releases).toBe(1);

    leaseClient.available = true;
    await waitFor(() => supervisor.getStatus().gateway === "leader");
    expect(state.maxActive).toBe(1);
  });
});
