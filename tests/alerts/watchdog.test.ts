import { describe, expect, it } from "vitest";
import { ReachabilityWatchdog } from "~/alerts/watchdog.js";

describe("ReachabilityWatchdog", () => {
  it("alerts once after the configured number of failures", async () => {
    const down = true;
    let alerts = 0;
    const watchdog = new ReachabilityWatchdog({
      check: async () => !down,
      onDown: async () => {
        alerts += 1;
      },
      logger: { error: () => {} },
    });

    await watchdog.run();
    expect(alerts).toBe(0);
    await watchdog.run();
    expect(alerts).toBe(1);
    await watchdog.run();
    expect(alerts).toBe(1);
    watchdog.stop();
  });

  it("resets after recovery and alerts again on a later outage", async () => {
    let down = false;
    let alerts = 0;
    const watchdog = new ReachabilityWatchdog({
      check: async () => !down,
      onDown: async () => {
        alerts += 1;
      },
      logger: { error: () => {} },
    });

    down = true;
    await watchdog.run();
    await watchdog.run();
    expect(alerts).toBe(1);

    down = false;
    await watchdog.run();
    down = true;
    await watchdog.run();
    await watchdog.run();
    expect(alerts).toBe(2);
    watchdog.stop();
  });

  it("retries delivery after a failed callback", async () => {
    let attempts = 0;
    const watchdog = new ReachabilityWatchdog({
      check: async () => false,
      onDown: async () => {
        attempts += 1;
        if (attempts === 1) {
          throw new Error("discord unavailable");
        }
      },
      logger: { error: () => {} },
    });

    await watchdog.run();
    await watchdog.run();
    await watchdog.run();
    expect(attempts).toBe(2);
    await watchdog.run();
    expect(attempts).toBe(2);
    watchdog.stop();
  });
});
