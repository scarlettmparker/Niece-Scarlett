import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { LeaseStore } from "~/instance/lease-store.js";

const tempDirs: string[] = [];

/**
 * Creates a lease store backed by a temporary state file.
 *
 * @param clock the mutable clock used by the store
 * @param ttlMs the lease duration in milliseconds
 * @return the store and its state file path
 */
function makeStore(
  clock: { now: number },
  ttlMs = 1000,
): { store: LeaseStore; filePath: string } {
  const dir = mkdtempSync(join(tmpdir(), "ns-lease-"));
  tempDirs.push(dir);
  const filePath = join(dir, "lease.json");
  const store = new LeaseStore({
    filePath,
    ttlMs,
    now: () => clock.now,
  });
  return { store, filePath };
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

describe("LeaseStore", () => {
  it("grants the lease to one prod instance", () => {
    const clock = { now: 0 };
    const { store } = makeStore(clock);

    expect(store.acquire({ instanceId: "vps", mode: "prod" })).toEqual({
      status: "leader",
    });
    expect(store.acquire({ instanceId: "other", mode: "prod" })).toEqual({
      status: "standby",
    });
  });

  it("extends the lease on renewal and releases it after expiry", () => {
    const clock = { now: 0 };
    const { store } = makeStore(clock);
    const request = { instanceId: "vps", mode: "prod" } as const;

    store.acquire(request);
    clock.now = 500;
    expect(store.renew(request)).toEqual({ status: "leader" });
    clock.now = 1200;
    expect(store.renew(request)).toEqual({ status: "leader" });
    clock.now = 2201;

    expect(store.renew(request)).toEqual({ status: "standby" });
    expect(store.acquire({ instanceId: "other", mode: "prod" })).toEqual({
      status: "leader",
    });
  });

  it("lets dev preempt prod after prod releases", () => {
    const clock = { now: 0 };
    const { store } = makeStore(clock);
    const prod = { instanceId: "vps", mode: "prod" } as const;
    const dev = { instanceId: "laptop", mode: "dev" } as const;

    expect(store.acquire(prod)).toEqual({ status: "leader" });
    expect(store.acquire(dev)).toEqual({
      status: "pending",
      retryAfterMs: 1000,
    });
    expect(store.renew(prod)).toEqual({ status: "revoked" });
    expect(store.acquire(dev)).toEqual({
      status: "pending",
      retryAfterMs: 1000,
    });

    store.release(prod);

    expect(store.acquire(dev)).toEqual({ status: "leader" });
    expect(store.acquire(prod)).toEqual({ status: "standby" });

    store.release(dev);

    expect(store.acquire(prod)).toEqual({ status: "leader" });
  });

  it("lets prod recover after a dev lease expires", () => {
    const clock = { now: 0 };
    const { store } = makeStore(clock);

    expect(store.acquire({ instanceId: "laptop", mode: "dev" })).toEqual({
      status: "leader",
    });
    clock.now = 1001;

    expect(store.acquire({ instanceId: "vps", mode: "prod" })).toEqual({
      status: "leader",
    });
  });

  it("cancels a pending dev takeover on release", () => {
    const clock = { now: 0 };
    const { store } = makeStore(clock);
    const prod = { instanceId: "vps", mode: "prod" } as const;
    const dev = { instanceId: "laptop", mode: "dev" } as const;

    store.acquire(prod);
    store.acquire(dev);
    store.release(dev);
    store.release(prod);

    expect(store.acquire({ instanceId: "other", mode: "prod" })).toEqual({
      status: "leader",
    });
  });

  it("keeps the current holder across a coordinator restart", () => {
    const clock = { now: 100 };
    const { store, filePath } = makeStore(clock);
    const prod = { instanceId: "vps", mode: "prod" } as const;

    expect(store.acquire(prod)).toEqual({ status: "leader" });
    const reloaded = new LeaseStore({
      filePath,
      ttlMs: 1000,
      now: () => clock.now,
    });

    expect(reloaded.acquire({ instanceId: "other", mode: "prod" })).toEqual({
      status: "standby",
    });
    clock.now = 500;
    expect(reloaded.renew(prod)).toEqual({ status: "leader" });
  });
});
