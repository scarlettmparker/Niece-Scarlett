/**
 * @fileoverview Configuration settings for the bot, loaded from environment variables.
 * @module config
 */
import { config } from "dotenv";

config();

export const botToken = process.env.BOT_TOKEN || "";
export const guildId = process.env.DISCORD_GUILD_ID || "";
export const coordinatorHost =
  process.env.NS_COORDINATOR_HOST || "127.0.0.1";
export const coordinatorPort = parseInt(
  process.env.NS_COORDINATOR_PORT || "3103",
  10,
);
export const coordinatorSecret = process.env.NS_COORDINATOR_SECRET || "";
export const coordinatorStateFile =
  process.env.NS_COORDINATOR_STATE_FILE ||
  "/var/lib/niece-scarlett-coordinator/lease.json";
export const coordinatorUrl = process.env.NS_COORDINATOR_URL || "";
export const instanceMode = process.env.NS_INSTANCE_MODE || "";
export const graphqlEndpoint =
  process.env.GRAPHQL_ENDPOINT || "http://localhost:8083/graphql";
export const clientId = process.env.CLIENT_ID || "niece-scarlett";
export const clientSecret = process.env.CLIENT_SECRET || "";
export const apiKey = process.env.NS_API_KEY || "";
export const host = process.env.SERVER_HOST || "0.0.0.0";
export const port = parseInt(process.env.SERVER_PORT || "3000", 10);
export const alertHost = process.env.ALERT_HOST || "127.0.0.1";
export const alertPort = parseInt(process.env.ALERT_PORT || "3010", 10);
export const alertSharedSecret = process.env.ALERT_SHARED_SECRET || "";
export const alertDryRun = process.env.ALERT_DRY_RUN === "true";
