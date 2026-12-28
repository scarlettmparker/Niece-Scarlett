import { describe, expect, it } from "vitest";
import { buildAlertApp } from "~/alerts/server.js";
import type { Alert, AlertSender } from "~/alerts/types.js";

class FakeSender implements AlertSender {
  readonly sent: Alert[] = [];
  failNext = false;

  async validate(): Promise<void> {}

  async send(alert: Alert): Promise<void> {
    if (this.failNext) {
      this.failNext = false;
      throw new Error("discord unavailable");
    }
    this.sent.push(alert);
  }
}

const token = "test-alert-token";
const kumaDown = {
  heartbeat: { status: 0, msg: "Connection refused" },
  monitor: { id: 6, name: "Sun (prod)", url: "https://sun.example" },
};
const kumaUp = {
  heartbeat: { status: 1, msg: "200 - OK" },
  monitor: { id: 6, name: "Sun (prod)" },
};

function buildTestApp(overrides: Partial<Parameters<typeof buildAlertApp>[0]> = {}) {
  const sender = new FakeSender();
  let now = 10_000;
  const app = buildAlertApp({
    token,
    cooldownMs: 1000,
    sender,
    now: () => now,
    logger: { error: () => {} },
    ...overrides,
  });
  return {
    app,
    sender,
    advance: (ms: number) => {
      now += ms;
    },
  };
}

describe("alert server", () => {
  it("answers health checks", async () => {
    const { app } = buildTestApp();
    const response = await app.inject({ method: "GET", url: "/health" });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ ok: true });
    await app.close();
  });

  it("reports a failed channel startup through health", async () => {
    const { app } = buildTestApp({
      getReadiness: () => "Alert channel is not in the configured guild",
    });
    const response = await app.inject({ method: "GET", url: "/health" });
    expect(response.statusCode).toBe(503);
    expect(response.json()).toEqual({
      ok: false,
      error: "Alert channel is not in the configured guild",
    });
    await app.close();
  });

  it("rejects missing and wrong tokens", async () => {
    const { app, sender } = buildTestApp();
    const missing = await app.inject({
      method: "POST",
      url: "/alerts/kuma",
      payload: kumaDown,
    });
    const wrong = await app.inject({
      method: "POST",
      url: "/alerts/kuma",
      headers: { "x-alert-token": "wrong" },
      payload: kumaDown,
    });

    expect(missing.statusCode).toBe(401);
    expect(wrong.statusCode).toBe(401);
    expect(sender.sent).toEqual([]);
    await app.close();
  });

  it("sends down alerts and ignores up heartbeats", async () => {
    const { app, sender } = buildTestApp();
    const down = await app.inject({
      method: "POST",
      url: "/alerts/kuma",
      headers: { "x-alert-token": token },
      payload: kumaDown,
    });
    const up = await app.inject({
      method: "POST",
      url: "/alerts/kuma",
      headers: { "x-alert-token": token },
      payload: kumaUp,
    });

    expect(down.statusCode).toBe(202);
    expect(down.json()).toEqual({
      ok: true,
      matched: 1,
      sent: 1,
      skipped: 0,
    });
    expect(up.statusCode).toBe(202);
    expect(up.json()).toEqual({
      ok: true,
      matched: 0,
      sent: 0,
      skipped: 0,
    });
    expect(sender.sent).toHaveLength(1);
    expect(sender.sent[0].name).toBe("Sun (prod)");
    await app.close();
  });

  it("dedupes repeated down alerts until the cooldown expires", async () => {
    const { app, sender, advance } = buildTestApp();
    const headers = { "x-alert-token": token };
    const first = await app.inject({
      method: "POST",
      url: "/alerts/kuma",
      headers,
      payload: kumaDown,
    });
    const second = await app.inject({
      method: "POST",
      url: "/alerts/kuma",
      headers,
      payload: kumaDown,
    });
    advance(1001);
    const third = await app.inject({
      method: "POST",
      url: "/alerts/kuma",
      headers,
      payload: kumaDown,
    });

    expect(first.json().sent).toBe(1);
    expect(second.json()).toEqual({
      ok: true,
      matched: 1,
      sent: 0,
      skipped: 1,
    });
    expect(third.json().sent).toBe(1);
    expect(sender.sent).toHaveLength(2);
    await app.close();
  });

  it("retries a failed delivery immediately", async () => {
    const { app, sender } = buildTestApp();
    sender.failNext = true;
    const headers = { "x-alert-token": token };
    const failed = await app.inject({
      method: "POST",
      url: "/alerts/kuma",
      headers,
      payload: kumaDown,
    });
    const retried = await app.inject({
      method: "POST",
      url: "/alerts/kuma",
      headers,
      payload: kumaDown,
    });

    expect(failed.statusCode).toBe(502);
    expect(retried.statusCode).toBe(202);
    expect(retried.json().sent).toBe(1);
    await app.close();
  });

  it("handles Grafana firing alerts and returns 400 for malformed payloads", async () => {
    const { app, sender } = buildTestApp();
    const headers = { "x-alert-token": token };
    const firing = await app.inject({
      method: "POST",
      url: "/alerts/grafana",
      headers,
      payload: {
        status: "firing",
        alerts: [
          {
            status: "firing",
            fingerprint: "disk-1",
            labels: { alertname: "DiskFull", severity: "warning" },
            annotations: { summary: "Root disk below 15 percent free" },
          },
        ],
      },
    });
    const resolved = await app.inject({
      method: "POST",
      url: "/alerts/grafana",
      headers,
      payload: {
        status: "resolved",
        alerts: [
          {
            status: "resolved",
            fingerprint: "disk-1",
            labels: { alertname: "DiskFull" },
          },
        ],
      },
    });
    const malformed = await app.inject({
      method: "POST",
      url: "/alerts/grafana",
      headers,
      payload: { status: "firing" },
    });

    expect(firing.statusCode).toBe(202);
    expect(firing.json().sent).toBe(1);
    expect(resolved.statusCode).toBe(202);
    expect(resolved.json().matched).toBe(0);
    expect(malformed.statusCode).toBe(400);
    expect(sender.sent).toHaveLength(1);
    await app.close();
  });
});
