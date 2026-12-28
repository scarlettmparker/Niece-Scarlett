import { EmbedBuilder } from "discord.js";
import type { Alert } from "./types.js";

/**
 * Shortens text to fit a Discord embed limit.
 *
 * @param value the text to shorten
 * @param max the maximum number of characters to keep
 * @return the original text, or a shortened version with an ellipsis
 */
function truncate(value: string, max: number): string {
  if (value.length <= max) {
    return value;
  }
  return `${value.slice(0, max - 1)}…`;
}

/**
 * Whether a string is a valid HTTP or HTTPS URL.
 *
 * @param value the candidate URL
 * @return true when the URL uses the HTTP or HTTPS protocol
 */
function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Builds the Discord mention, embed and allowed mentions for an alert.
 *
 * @param alert the normalized alert
 * @param userId the Discord user id to mention
 * @return the message body for a Discord channel message
 */
export function renderAlertMessage(alert: Alert, userId: string) {
  const fields = [
    { name: "Service", value: truncate(alert.name, 1024), inline: true },
    { name: "State", value: "down", inline: true },
    { name: "Severity", value: alert.severity, inline: true },
    { name: "Source", value: alert.source, inline: true },
  ];
  if (alert.targetUrl && isHttpUrl(alert.targetUrl)) {
    fields.push({
      name: "Target",
      value: truncate(alert.targetUrl, 1024),
      inline: false,
    });
  }

  const embed = new EmbedBuilder()
    .setTitle(truncate(`${alert.name} is down`, 256))
    .setDescription(truncate(alert.summary, 4096))
    .setColor(alert.severity === "critical" ? 0xdc2626 : 0xf59e0b)
    .addFields(fields)
    .setTimestamp();

  if (alert.url && isHttpUrl(alert.url)) {
    embed.setURL(alert.url);
  }

  return {
    content: `<@${userId}>`,
    embeds: [embed.toJSON()],
    allowedMentions: { parse: [] as [], users: [userId] },
  };
}
