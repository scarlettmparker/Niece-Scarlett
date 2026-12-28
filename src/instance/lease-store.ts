import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { dirname } from "node:path";

export type InstanceMode = "prod" | "dev";

export type LeaseStatus = "leader" | "standby" | "pending" | "revoked";

export interface LeaseRequest {
  /**
   * The unique id for the process asking for the lease.
   */
  instanceId: string;
  /**
   * The instance type. Dev instances can preempt prod instances.
   */
  mode: InstanceMode;
}

export interface LeaseResponse {
  /**
   * The result of the lease request.
   */
  status: LeaseStatus;
  /**
   * How long to wait before retrying a pending request.
   */
  retryAfterMs?: number;
}

export interface LeaseStoreOptions {
  /**
   * The path used to persist the current lease.
   */
  filePath: string;
  /**
   * How long a lease stays valid without a renewal.
   */
  ttlMs: number;
  /**
   * An optional clock for tests.
   */
  now?: () => number;
}

interface LeaseHolder {
  /**
   * The id of the instance holding the lease.
   */
  instanceId: string;
  /**
   * The mode of the instance holding the lease.
   */
  mode: InstanceMode;
}

type LeasePhase = "idle" | "held" | "revoking";

interface PersistedLease {
  /**
   * The current phase of the lease.
   */
  state: LeasePhase;
  /**
   * The instance currently holding the lease.
   */
  holder?: LeaseHolder;
  /**
   * The timestamp when the current holder loses the lease.
   */
  expiresAt?: number;
  /**
   * The dev instance waiting to take over from prod.
   */
  next?: LeaseHolder;
}

/**
 * The default lease duration in milliseconds.
 */
export const LEASE_TTL_MS = 30_000;

/**
 * The longest instance id accepted by the store.
 */
export const MAX_INSTANCE_ID_LENGTH = 200;

/**
 * Stores the gateway lease and enforces single-owner handoff between instances.
 */
export class LeaseStore {
  private state: PersistedLease;
  private readonly filePath: string;
  private readonly ttlMs: number;
  private readonly now: () => number;

  /**
   * Creates a lease store and loads any persisted state.
   *
   * @param options the state file, lease duration and clock
   */
  constructor(options: LeaseStoreOptions) {
    this.filePath = options.filePath;
    this.ttlMs = options.ttlMs;
    this.now = options.now ?? Date.now;
    this.state = this.load();
  }

  /**
   * Requests the lease for an instance.
   *
   * @param request the instance asking for the lease
   * @return whether the caller is leader, standby, pending or revoked
   */
  acquire(request: LeaseRequest): LeaseResponse {
    const now = this.now();
    let draft = this.normalize({ ...this.state }, now);

    if (draft.state === "idle") {
      draft = {
        state: "held",
        holder: { ...request },
        expiresAt: now + this.ttlMs,
      };
      this.commit(draft);
      return { status: "leader" };
    }

    const holder = draft.holder;
    if (
      holder?.instanceId === request.instanceId &&
      holder.mode === request.mode
    ) {
      if (draft.state === "revoking") {
        return { status: "revoked" };
      }
      draft.expiresAt = now + this.ttlMs;
      this.commit(draft);
      return { status: "leader" };
    }

    if (
      draft.state === "held" &&
      holder?.mode === "prod" &&
      request.mode === "dev"
    ) {
      const expiresAt = draft.expiresAt ?? now;
      draft = {
        state: "revoking",
        holder,
        expiresAt,
        next: { ...request },
      };
      this.commit(draft);
      return {
        status: "pending",
        retryAfterMs: Math.max(0, expiresAt - now),
      };
    }

    if (
      draft.state === "revoking" &&
      draft.next?.instanceId === request.instanceId &&
      draft.next.mode === request.mode
    ) {
      return {
        status: "pending",
        retryAfterMs: Math.max(0, (draft.expiresAt ?? now) - now),
      };
    }

    return { status: "standby" };
  }

  /**
   * Extends the lease for the current holder.
   *
   * @param request the instance that believes it holds the lease
   * @return whether the lease is still held or was revoked
   */
  renew(request: LeaseRequest): LeaseResponse {
    const now = this.now();
    const draft = this.normalize({ ...this.state }, now);
    const holder = draft.holder;

    if (
      draft.state === "idle" ||
      holder?.instanceId !== request.instanceId ||
      holder.mode !== request.mode
    ) {
      return { status: "standby" };
    }

    if (draft.state === "revoking") {
      return { status: "revoked" };
    }

    draft.expiresAt = now + this.ttlMs;
    this.commit(draft);
    return { status: "leader" };
  }

  /**
   * Releases the lease or cancels a pending dev takeover.
   *
   * @param request the instance giving up its claim
   */
  release(request: LeaseRequest): void {
    const now = this.now();
    let draft = this.normalize({ ...this.state }, now);

    if (draft.state === "idle") {
      return;
    }

    const holder = draft.holder;
    if (
      holder?.instanceId === request.instanceId &&
      holder.mode === request.mode
    ) {
      if (draft.state === "revoking" && draft.next) {
        draft = {
          state: "held",
          holder: draft.next,
          expiresAt: now + this.ttlMs,
        };
      } else {
        draft = { state: "idle" };
      }
      this.commit(draft);
      return;
    }

    if (
      draft.state === "revoking" &&
      draft.next?.instanceId === request.instanceId &&
      draft.next.mode === request.mode
    ) {
      this.commit({
        state: draft.state,
        holder: draft.holder,
        expiresAt: draft.expiresAt,
      });
    }
  }

  /**
   * Loads the persisted lease state from disk.
   *
   * @return the stored lease, or an idle lease when no file exists
   */
  private load(): PersistedLease {
    if (!existsSync(this.filePath)) {
      return { state: "idle" };
    }
    const raw = readFileSync(this.filePath, "utf8");
    const parsed = JSON.parse(raw) as PersistedLease;
    if (
      parsed.state !== "idle" &&
      parsed.state !== "held" &&
      parsed.state !== "revoking"
    ) {
      throw new Error("Lease state file is invalid");
    }
    return parsed;
  }

  /**
   * Drops an expired lease and returns the state to use.
   *
   * @param state the lease state to inspect
   * @param now the current timestamp
   * @return the active lease, or an idle lease when it has expired
   */
  private normalize(state: PersistedLease, now: number): PersistedLease {
    if (state.state === "idle") {
      return state;
    }
    if (state.expiresAt === undefined || state.expiresAt <= now) {
      return { state: "idle" };
    }
    return state;
  }

  /**
   * Writes the lease state atomically and makes it current.
   *
   * @param state the new lease state
   */
  private commit(state: PersistedLease): void {
    mkdirSync(dirname(this.filePath), { recursive: true });
    const tempPath = `${this.filePath}.tmp`;
    writeFileSync(tempPath, `${JSON.stringify(state)}\n`, { mode: 0o600 });
    renameSync(tempPath, this.filePath);
    this.state = state;
  }
}
