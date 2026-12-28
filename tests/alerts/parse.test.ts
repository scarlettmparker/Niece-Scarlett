import { describe, expect, it } from "vitest";
import {
  parseGrafanaAlerts,
  parseKumaAlert,
} from "~/alerts/parse.js";
import { AlertPayloadError } from "~/alerts/types.js";

describe("parseKumaAlert", () => {
  it("parses a down heartbeat", () => {
    const alerts = parseKumaAlert({
      heartbeat: { status: 0, msg: "Connection refused" },
      monitor: { id: 6, name: "Sun (prod)", url: "https://sun.example" },
    });

    expect(alerts).toEqual([
      {
        source: "kuma",
        key: "kuma:6",
        name: "Sun (prod)",
        severity: "critical",
        summary: "Connection refused",
        url: "https://sun.example",
      },
    ]);
  });

  it("ignores up and pending heartbeats", () => {
    expect(
      parseKumaAlert({
        heartbeat: { status: 1, msg: "200 - OK" },
        monitor: { id: 6, name: "Sun (prod)" },
      }),
    ).toEqual([]);
    expect(
      parseKumaAlert({
        heartbeat: { status: 2, msg: "Pending" },
        monitor: { id: 6, name: "Sun (prod)" },
      }),
    ).toEqual([]);
  });

  it("rejects malformed payloads", () => {
    expect(() => parseKumaAlert(null)).toThrow(AlertPayloadError);
    expect(() => parseKumaAlert({ monitor: {} })).toThrow(AlertPayloadError);
    expect(() =>
      parseKumaAlert({ heartbeat: { status: "down" } }),
    ).toThrow(AlertPayloadError);
  });
});

describe("parseGrafanaAlerts", () => {
  it("parses firing alerts and drops resolved entries", () => {
    const alerts = parseGrafanaAlerts({
      status: "firing",
      alerts: [
        {
          status: "firing",
          fingerprint: "cpu-fingerprint",
          labels: {
            alertname: "HighCpu",
            severity: "critical",
            instance: "windcatcher",
          },
          annotations: { summary: "CPU above 90 percent" },
          generatorURL: "https://grafana.example/alert",
        },
        {
          status: "resolved",
          fingerprint: "disk-fingerprint",
          labels: { alertname: "DiskFull", severity: "critical" },
          annotations: { summary: "Disk full" },
        },
        {
          status: "firing",
          fingerprint: "memory-fingerprint",
          labels: { alertname: "HighMemory", severity: "warning" },
          annotations: { description: "Memory above 80 percent" },
        },
      ],
    });

    expect(alerts).toEqual([
      {
        source: "grafana",
        key: "grafana:cpu-fingerprint",
        name: "HighCpu",
        severity: "critical",
        summary: "CPU above 90 percent",
        url: "https://grafana.example/alert",
      },
      {
        source: "grafana",
        key: "grafana:memory-fingerprint",
        name: "HighMemory",
        severity: "warning",
        summary: "Memory above 80 percent",
      },
    ]);
  });

  it("ignores resolved webhook deliveries", () => {
    expect(
      parseGrafanaAlerts({
        status: "resolved",
        alerts: [
          {
            status: "resolved",
            fingerprint: "cpu-fingerprint",
            labels: { alertname: "HighCpu" },
          },
        ],
      }),
    ).toEqual([]);
  });

  it("rejects malformed payloads", () => {
    expect(() => parseGrafanaAlerts("nope")).toThrow(AlertPayloadError);
    expect(() => parseGrafanaAlerts({ status: "firing" })).toThrow(
      AlertPayloadError,
    );
    expect(() =>
      parseGrafanaAlerts({ status: "firing", alerts: [null] }),
    ).toThrow(AlertPayloadError);
  });
});
