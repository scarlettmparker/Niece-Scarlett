import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { buildCoordinatorApp } from "~/instance/coordinator-app.js";
import { CoordinatorClient } from "~/instance/coordinator-client.js";
import { LeaseStore } from "~/instance/lease-store.js";

const token = "test-coordinator-secret";
const tempDirs: string[] = [];

/**
 * Starts a coordinator app for a client integration test.
 *
 * @return the app and its base URL
 */
async function startCoordinator(): Promise<{
  app: ReturnType<typeof buildCoordinatorApp>;
  baseUrl: string;
}> {
  const dir = mkdtempSync(join(tmpdir(), "ns-coordinator-client-"));
  tempDirs.push(dir);
  const store = new LeaseStore({
    filePath: join(dir, "lease.json"),
    ttlMs: 1000,
  });
  const app = buildCoordinatorApp({ token, store });
  const baseUrl = await app.listen({ host: "127.0.0.1", port: 0 });
  return { app, baseUrl };
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

describe("CoordinatorClient", () => {
  it("acquires, renews and releases a lease", async () => {
    const { app, baseUrl } = await startCoordinator();
    const client = new CoordinatorClient({ baseUrl, token });
    const request = { instanceId: "vps", mode: "prod" } as const;

    expect(await client.acquire(request)).toEqual({ status: "leader" });
    expect(await client.renew(request)).toEqual({ status: "leader" });
    await client.release(request);

    const dev = { instanceId: "laptop", mode: "dev" } as const;
    expect(await client.acquire(dev)).toEqual({ status: "leader" });
    await app.close();
  });

  it("throws when the coordinator rejects the request", async () => {
    const { app, baseUrl } = await startCoordinator();
    const client = new CoordinatorClient({ baseUrl, token: "wrong" });

    await expect(
      client.acquire({ instanceId: "vps", mode: "prod" }),
    ).rejects.toThrow("Coordinator returned HTTP 401");
    await app.close();
  });
});
