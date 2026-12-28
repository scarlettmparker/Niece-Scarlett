/**
 * @fileoverview Main entry point: starts the HTTP and alert servers, then runs
 * the Discord gateway supervisor.
 */
import { randomUUID } from "node:crypto";
import { hostname } from "node:os";
import { startAlertServer } from "./src/alerts/server.js";
import {
  botToken,
  coordinatorSecret,
  coordinatorUrl,
  instanceMode,
} from "./config.js";
import { createDiscordClient } from "./src/index.js";
import { CoordinatorClient } from "./src/instance/coordinator-client.js";
import type { InstanceMode } from "./src/instance/lease-store.js";
import { InstanceSupervisor } from "./src/instance/supervisor.js";
import { startServer } from "./src/server.js";

/**
 * Parses the configured instance mode.
 *
 * @param value the NS_INSTANCE_MODE value
 * @return the validated instance mode
 */
function parseInstanceMode(value: string): InstanceMode {
  if (value === "prod" || value === "dev") {
    return value;
  }
  throw new Error("NS_INSTANCE_MODE must be prod or dev");
}

/**
 * Reads a required string from the environment config.
 *
 * @param name the environment variable name
 * @param value the loaded value
 * @return the non-empty value
 */
function requireConfig(name: string, value: string): string {
  if (!value) {
    throw new Error(`${name} is not set`);
  }
  return value;
}

const mode = parseInstanceMode(instanceMode);
const leaseClient = new CoordinatorClient({
  baseUrl: requireConfig("NS_COORDINATOR_URL", coordinatorUrl),
  token: requireConfig("NS_COORDINATOR_SECRET", coordinatorSecret),
});
const supervisor = new InstanceSupervisor({
  leaseClient,
  mode,
  instanceId: `${hostname()}:${process.pid}:${randomUUID()}`,
  token: requireConfig("BOT_TOKEN", botToken),
  createClient: createDiscordClient,
});

const runningServer = await startServer(() => supervisor.getStatus());
const alertServer = await startAlertServer();
supervisor.start();

let shuttingDown = false;

/**
 * Stops the gateway, alert server and HTTP server.
 */
async function shutdown(): Promise<void> {
  if (shuttingDown) {
    return;
  }
  shuttingDown = true;
  await supervisor.stop();
  await alertServer.app.close();
  await runningServer.app.close();
}

/**
 * Handles a termination signal with a clean shutdown.
 */
function handleSignal(): void {
  void shutdown()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error("Shutdown failed", error);
      process.exit(1);
    });
}

process.once("SIGTERM", handleSignal);
process.once("SIGINT", handleSignal);
