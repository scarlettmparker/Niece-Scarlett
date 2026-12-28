export type AlertSource = "kuma" | "grafana" | "watchdog";

export type AlertSeverity = "critical" | "warning";

export interface Alert {
  /**
   * The system that reported the alert.
   */
  source: AlertSource;
  /**
   * The stable identifier used for cooldown deduplication.
   */
  key: string;
  /**
   * The monitored service or host name.
   */
  name: string;
  /**
   * The alert urgency.
   */
  severity: AlertSeverity;
  /**
   * The short explanation shown in the Discord embed.
   */
  summary: string;
  /**
   * An optional HTTP link attached to the embed title.
   */
  url?: string;
  /**
   * An optional HTTP link to the monitored service target.
   */
  targetUrl?: string;
}

export interface AlertSender {
  /**
   * Sends a single alert to its destination.
   *
   * @param alert the normalized alert to send
   */
  send(alert: Alert): Promise<void>;
  /**
   * Checks that the destination is usable before alerts arrive.
   */
  validate(): Promise<void>;
}

export class AlertPayloadError extends Error {
  /**
   * Creates an error for a malformed alert payload.
   *
   * @param message the reason the payload was rejected
   */
  constructor(message: string) {
    super(message);
    this.name = "AlertPayloadError";
  }
}
