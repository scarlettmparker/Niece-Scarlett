import {
  GRAFANA_URL,
  UPTIME_KUMA_URL,
} from "./constants.js";
import { AlertPayloadError, type Alert, type AlertSeverity } from "./types.js";

type JsonRecord = Record<string, unknown>;

/**
 * Returns a plain object view of a JSON value, or null for other shapes.
 *
 * @param value the JSON value to inspect
 * @return the object record, or null when value is not an object
 */
function asRecord(value: unknown): JsonRecord | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  return value as JsonRecord;
}

/**
 * Reads a non-empty trimmed string from a JSON value.
 *
 * @param value the JSON value to inspect
 * @return the trimmed string, or null when it is empty or not a string
 */
function readString(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Reads a stable string identifier from a number or non-empty string.
 *
 * @param value the JSON value to inspect
 * @return the identifier text, or null when no identifier is present
 */
function readKeyPart(value: unknown): string | null {
  if (typeof value === "string" && value.trim().length > 0) {
    return value.trim();
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  return null;
}

/**
 * Resolves a JSON value into an absolute HTTP or HTTPS URL.
 *
 * @param value the JSON value to inspect
 * @param base an optional base URL for relative values
 * @return the resolved URL, or null when the value is not a valid HTTP URL
 */
function readHttpUrl(value: unknown, base?: string): string | null {
  const raw = readString(value);
  if (!raw) {
    return null;
  }
  try {
    const url = base ? new URL(raw, base) : new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }
    return url.href;
  } catch {
    return null;
  }
}

/**
 * Converts an Uptime Kuma webhook payload into normalized down alerts.
 *
 * @param payload the parsed webhook request body
 * @return one alert when the heartbeat is down, otherwise an empty list
 */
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
  const monitorId =
    readKeyPart(monitor.id) ?? readKeyPart(root.monitorId);
  const keyPart =
    monitorId ??
    readString(monitor.url) ??
    name;
  const summary =
    readString(heartbeat.msg) ?? readString(root.msg) ?? `${name} is down`;
  const monitorUrl = monitorId
    ? readHttpUrl(
        `/dashboard/${encodeURIComponent(monitorId)}`,
        `${UPTIME_KUMA_URL}/`,
      ) ?? readHttpUrl(UPTIME_KUMA_URL)
    : readHttpUrl(UPTIME_KUMA_URL);
  const targetUrl =
    readHttpUrl(monitor.url) ?? readHttpUrl(root.url) ?? undefined;

  return [
    {
      source: "kuma",
      key: `kuma:${keyPart}`,
      name,
      severity: "critical",
      summary,
      ...(monitorUrl ? { url: monitorUrl } : {}),
      ...(targetUrl ? { targetUrl } : {}),
    },
  ];
}

/**
 * Converts a Grafana or Alertmanager webhook payload into firing alerts.
 *
 * @param payload the parsed webhook request body
 * @return one normalized alert for each firing entry
 */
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

  const grafanaBase = `${GRAFANA_URL}/`;
  const fallbackUrl =
    readHttpUrl(`${GRAFANA_URL}/alerting/list`) ?? undefined;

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
    const url =
      readHttpUrl(raw.generatorURL, grafanaBase) ??
      readHttpUrl(raw.dashboardURL, grafanaBase) ??
      readHttpUrl(raw.panelURL, grafanaBase) ??
      fallbackUrl;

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
