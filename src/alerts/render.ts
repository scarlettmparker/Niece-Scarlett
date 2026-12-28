import type { Alert } from "./types.js";

function truncate(value: string, max: number): string {
  if (value.length <= max) {
    return value;
  }
  return `${value.slice(0, max - 1)}…`;
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function renderAlertMessage(alert: Alert, userId: string) {
  const embed: {
    title: string;
    description: string;
    color: number;
    fields: { name: string; value: string; inline: boolean }[];
    timestamp: string;
    url?: string;
  } = {
    title: truncate(`${alert.name} is down`, 256),
    description: truncate(alert.summary, 4096),
    color: alert.severity === "critical" ? 0xdc2626 : 0xf59e0b,
    fields: [
      { name: "Service", value: truncate(alert.name, 1024), inline: true },
      { name: "State", value: "down", inline: true },
      { name: "Severity", value: alert.severity, inline: true },
      { name: "Source", value: alert.source, inline: true },
    ],
    timestamp: new Date().toISOString(),
  };

  if (alert.url && isHttpUrl(alert.url)) {
    embed.url = alert.url;
  }

  return {
    content: `<@${userId}>`,
    embeds: [embed],
    allowedMentions: { parse: [] as [], users: [userId] },
  };
}
