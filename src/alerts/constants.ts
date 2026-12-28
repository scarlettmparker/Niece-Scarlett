/**
 * The Discord channel that receives homelab alerts.
 */
export const ALERT_CHANNEL_ID = "1587142791635673315";

/**
 * The Discord user mentioned by every homelab alert.
 */
export const ALERT_USER_ID = "1310531013700751441";

/**
 * The minimum delay between repeated alerts for the same key.
 */
export const ALERT_COOLDOWN_MS = 15 * 60 * 1000;

/**
 * The guild that must own the alert channel.
 */
export const ALERT_GUILD_ID = "1316750556991197224";

/**
 * The base URL of the Uptime Kuma interface.
 */
export const UPTIME_KUMA_URL = "https://uptime.int.scarlettparker.co.uk";

/**
 * The base URL of the Grafana interface.
 */
export const GRAFANA_URL = "https://monitor.int.scarlettparker.co.uk";
