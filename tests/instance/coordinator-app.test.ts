import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { buildCoordinatorApp } from "~/instance/coordinator-app.js";
import { LeaseStore } from "~/instance/lease-store.js";

const token = "test-coordinator-secret";
const tempDirs: string[] = [];

/**
 * Builds a coordinator app with a temporary lease store.
 *
 * @param clock the mutable clock used by the store
 * @return the Fastify app and lease store
 */
function makeTestApp(clock = { now: 0 }) {
  const dir = mkdtempSync(join(tmpdir(), "ns-coordinator-"));
  tempDirs.push(dir);
  const store = new LeaseStore({
    filePath: join(dir, "lease.json"),
    ttlMs: 1000,
    now: () => clock.now,
  });
  const app = buildCoordinatorApp({ token, store });
  return { app, store, clock };
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

describe("coordinator app", () => {
  it("answers health checks without authentication", async () => {
    const { app } = makeTestApp();
    const response = await app.inject({ method: "GET", url: "/health" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ ok: true });
    await app.close();
  });

  it("rejects missing and wrong bearer tokens", async () => {
    const { app } = makeTestApp();
    const missing = await app.inject({
      method: "POST",
      url: "/lease/acquire",
      payload: { instanceId: "vps", mode: "prod" },
    });
    const wrong = await app.inject({
      method: "POST",
      url: "/lease/acquire",
      headers: { authorization: "Bearer wrong" },
      payload: { instanceId: "vps", mode: "prod" },
    });

    expect(missing.statusCode).toBe(401);
    expect(wrong.statusCode).toBe(401);
    await app.close();
  });

  it("rejects invalid lease request bodies", async () => {
    const { app } = makeTestApp();
    const invalid = await app.inject({
      method: "POST",
      url: "/lease/acquire",
      headers: { authorization: `Bearer ${token}` },
      payload: { instanceId: "", mode: "prod" },
    });
    const wrongMode = await app.inject({
      method: "POST",
      url: "/lease/renew",
      headers: { authorization: `Bearer ${token}` },
      payload: { instanceId: "vps", mode: "staging" },
    });

    expect(invalid.statusCode).toBe(400);
    expect(wrongMode.statusCode).toBe(400);
    await app.close();
  });

  it("hands the lease from prod to dev through a revoke and release", async () => {
    const clock = { now: 0 };
    const { app } = makeTestApp(clock);
    const headers = { authorization: `Bearer ${token}` };
    const prod = { instanceId: "vps", mode: "prod" };
    const dev = { instanceId: "laptop", mode: "dev" };

    const prodLeader = await app.inject({
      method: "POST",
      url: "/lease/acquire",
      headers,
      payload: prod,
    });
    const devPending = await app.inject({
      method: "POST",
      url: "/lease/acquire",
      headers,
      payload: dev,
    });
    const prodRevoked = await app.inject({
      method: "POST",
      url: "/lease/renew",
      headers,
      payload: prod,
    });
    const prodRelease = await app.inject({
      method: "POST",
      url: "/lease/release",
      headers,
      payload: prod,
    });
    const devLeader = await app.inject({
      method: "POST",
      url: "/lease/acquire",
      headers,
      payload: dev,
    });

    expect(prodLeader.json()).toEqual({ status: "leader" });
    expect(devPending.json()).toEqual({
      status: "pending",
      retryAfterMs: 1000,
    });
    expect(prodRevoked.json()).toEqual({ status: "revoked" });
    expect(prodRelease.statusCode).toBe(200);
    expect(devLeader.json()).toEqual({ status: "leader" });
    await app.close();
  });
});
