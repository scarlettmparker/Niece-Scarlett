import { describe, expect, it } from "vitest";
import { AlertCooldown } from "~/alerts/dedupe.js";

describe("AlertCooldown", () => {
  it("claims a key once until the window expires", () => {
    const cooldown = new AlertCooldown(1000);
    expect(cooldown.claim("kuma:6", 100)).toBe(true);
    expect(cooldown.claim("kuma:6", 500)).toBe(false);
    expect(cooldown.claim("kuma:6", 1100)).toBe(true);
  });

  it("allows retrying after a failed send", () => {
    const cooldown = new AlertCooldown(1000);
    expect(cooldown.claim("kuma:6", 100)).toBe(true);
    cooldown.forget("kuma:6");
    expect(cooldown.claim("kuma:6", 100)).toBe(true);
  });

  it("keeps different keys independent", () => {
    const cooldown = new AlertCooldown(1000);
    expect(cooldown.claim("kuma:6", 100)).toBe(true);
    expect(cooldown.claim("kuma:8", 100)).toBe(true);
    expect(cooldown.claim("kuma:6", 100)).toBe(false);
  });
});
