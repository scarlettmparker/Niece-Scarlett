import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  parseGrafanaAlerts,
  parseKumaAlert,
} from "~/alerts/parse.js";
import { AlertPayloadError } from "~/alerts/types.js";

function readFixture(name: string): unknown {
  const path = new URL(`./fixtures/${name}`, import.meta.url);
  return JSON.parse(readFileSync(path, "utf8"));
}

describe("parseKumaAlert", () => {
  it("parses a down heartbeat with monitor and target links", () => {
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
        url: "https://uptime.int.scarlettparker.co.uk/dashboard/6",
        targetUrl: "https://sun.example/",
      },
    ]);
  });

  it("parses the captured Kuma down payload", () => {
    const alerts = parseKumaAlert(readFixture("kuma-down.json"));

    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({
      source: "kuma",
      key: "kuma:12",
      name: "Filestore (int)",
      severity: "critical",
      url: "https://uptime.int.scarlettparker.co.uk/dashboard/12",
      targetUrl: "https://filestore.int.scarlettparker.co.uk/",
    });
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
        url: "https://monitor.int.scarlettparker.co.uk/alerting/list",
      },
    ]);
  });

  it("parses the captured Grafana firing payload with links for warnings", () => {
    const alerts = parseGrafanaAlerts(readFixture("grafana-firing.json"));

    expect(alerts).toHaveLength(3);
    expect(alerts.every((alert) => alert.url?.startsWith(
      "https://monitor.int.scarlettparker.co.uk/alerting/grafana/",
    ))).toBe(true);
    const warning = alerts.find((alert) => alert.severity === "warning");
    expect(warning).toMatchObject({
      source: "grafana",
      severity: "warning",
      url: "https://monitor.int.scarlettparker.co.uk/alerting/grafana/root-disk-low/view?orgId=1",
    });
  });

  it("falls back through dashboard and panel links and then alerting list", () => {
    const alerts = parseGrafanaAlerts({
      status: "firing",
      alerts: [
        {
          status: "firing",
          fingerprint: "dashboard-link",
          labels: { alertname: "DashboardAlert", severity: "warning" },
          dashboardURL: "/d/homelab/overview",
        },
        {
          status: "firing",
          fingerprint: "panel-link",
          labels: { alertname: "PanelAlert", severity: "warning" },
          panelURL: "/d/homelab/overview?viewPanel=2",
        },
        {
          status: "firing",
          fingerprint: "invalid-link",
          labels: { alertname: "InvalidLink", severity: "warning" },
          generatorURL: "javascript:alert(1)",
        },
      ],
    });

    expect(alerts.map((alert) => alert.url)).toEqual([
      "https://monitor.int.scarlettparker.co.uk/d/homelab/overview",
      "https://monitor.int.scarlettparker.co.uk/d/homelab/overview?viewPanel=2",
      "https://monitor.int.scarlettparker.co.uk/alerting/list",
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
