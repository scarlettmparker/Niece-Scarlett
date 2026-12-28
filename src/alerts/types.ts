export type AlertSource = "kuma" | "grafana" | "watchdog";

export type AlertSeverity = "critical" | "warning";

export interface Alert {
  source: AlertSource;
  key: string;
  name: string;
  severity: AlertSeverity;
  summary: string;
  url?: string;
}

export interface AlertSender {
  send(alert: Alert): Promise<void>;
  validate(): Promise<void>;
}

export class AlertPayloadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AlertPayloadError";
  }
}
