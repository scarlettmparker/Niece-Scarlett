import { AlertPayloadError, type Alert, type AlertSeverity } from "./types.js";

type JsonRecord = Record<string, unknown>;

function asRecord(value: unknown): JsonRecord | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  return value as JsonRecord;
}

function readString(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function readKeyPart(value: unknown): string | null {
  if (typeof value === "string" && value.trim().length > 0) {
    return value.trim();
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  return null;
}

export function parseKumaAlert(payload: unknown): Alert[] {
  const root = asRecord(payload);
  if (!root) {
    throw new AlertPayloadError("Kuma payload must be an object");
  }

  const heartbeat = asRecord(root.heartbeat);
  if (!heartbeat) {
    throw new AlertPayloadError("Kuma payload is missing heartbeat");
  }

  if (typeof heartbeat.status !== "number") {
    throw new AlertPayloadError("Kuma heartbeat status is missing");
  }

  if (heartbeat.status !== 0) {
    return [];
  }

  const monitor = asRecord(root.monitor) ?? {};
  const name =
    readString(monitor.name) ??
    readString(root.monitorName) ??
    "Uptime Kuma monitor";
  const keyPart =
    readKeyPart(monitor.id) ??
    readKeyPart(root.monitorId) ??
    readString(monitor.url) ??
    name;
  const summary =
    readString(heartbeat.msg) ?? readString(root.msg) ?? `${name} is down`;
  const url = readString(monitor.url) ?? readString(root.url) ?? undefined;

  return [
    {
      source: "kuma",
      key: `kuma:${keyPart}`,
      name,
      severity: "critical",
      summary,
      ...(url ? { url } : {}),
    },
  ];
}

export function parseGrafanaAlerts(payload: unknown): Alert[] {
  const root = asRecord(payload);
  if (!root) {
    throw new AlertPayloadError("Grafana payload must be an object");
  }

  if (typeof root.status !== "string") {
    throw new AlertPayloadError("Grafana payload is missing status");
  }

  if (root.status !== "firing") {
    return [];
  }

  if (!Array.isArray(root.alerts)) {
    throw new AlertPayloadError("Grafana payload is missing alerts");
  }

  const alerts: Alert[] = [];
  for (const entry of root.alerts) {
    const raw = asRecord(entry);
    if (!raw) {
      throw new AlertPayloadError("Grafana alert entry must be an object");
    }

    const status = readString(raw.status) ?? root.status;
    if (status !== "firing") {
      continue;
    }

    const labels = asRecord(raw.labels) ?? {};
    const annotations = asRecord(raw.annotations) ?? {};
    const name =
      readString(labels.alertname) ??
      readString(root.title) ??
      "Grafana alert";
    const severityLabel = readString(labels.severity)?.toLowerCase();
    const severity: AlertSeverity =
      severityLabel === "critical" ? "critical" : "warning";
    const summary =
      readString(annotations.summary) ??
      readString(annotations.description) ??
      name;
    const fingerprint =
      readString(raw.fingerprint) ??
      readString(labels.instance) ??
      name;
    const url = readString(raw.generatorURL) ?? undefined;

    alerts.push({
      source: "grafana",
      key: `grafana:${fingerprint}`,
      name,
      severity,
      summary,
      ...(url ? { url } : {}),
    });
  }

  return alerts;
}
