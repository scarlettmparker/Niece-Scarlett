import { describe, expect, it } from "vitest";
import { renderAlertMessage } from "~/alerts/render.js";
import type { Alert } from "~/alerts/types.js";

const baseAlert: Alert = {
  source: "kuma",
  key: "kuma:6",
  name: "Sun (prod)",
  severity: "critical",
  summary: "Connection refused",
  url: "https://uptime.int/status/6",
};

describe("renderAlertMessage", () => {
  it("mentions only the configured user", () => {
    const message = renderAlertMessage(baseAlert, "1310531013700751441");

    expect(message.content).toBe("<@1310531013700751441>");
    expect(message.allowedMentions).toEqual({
      parse: [],
      users: ["1310531013700751441"],
    });
    expect(message.embeds).toHaveLength(1);
    expect(message.embeds[0].title).toBe("Sun (prod) is down");
    expect(message.embeds[0].url).toBe("https://uptime.int/status/6");
    expect(message.embeds[0].fields).toEqual(
      expect.arrayContaining([
        { name: "Service", value: "Sun (prod)", inline: true },
        { name: "State", value: "down", inline: true },
        { name: "Severity", value: "critical", inline: true },
        { name: "Source", value: "kuma", inline: true },
      ]),
    );
  });

  it("uses a warning color and drops non-http URLs", () => {
    const message = renderAlertMessage(
      {
        ...baseAlert,
        severity: "warning",
        summary: "Disk above 85 percent",
        url: "javascript:alert(1)",
      },
      "42",
    );

    expect(message.embeds[0].color).toBe(0xf59e0b);
    expect(message.embeds[0].url).toBeUndefined();
    expect(message.embeds[0].description).toBe("Disk above 85 percent");
  });

  it("truncates oversized text", () => {
    const message = renderAlertMessage(
      {
        ...baseAlert,
        name: "x".repeat(300),
        summary: "y".repeat(5000),
      },
      "42",
    );

    expect(message.embeds[0].title).toHaveLength(256);
    expect(message.embeds[0].description).toHaveLength(4096);
  });
});
