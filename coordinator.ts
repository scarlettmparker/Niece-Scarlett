/**
 * @fileoverview Main entry point for the shared lease coordinator.
 */
import {
  coordinatorHost,
  coordinatorPort,
  coordinatorSecret,
  coordinatorStateFile,
} from "./config.js";
import { buildCoordinatorApp } from "./src/instance/coordinator-app.js";
import { LEASE_TTL_MS, LeaseStore } from "./src/instance/lease-store.js";

if (!coordinatorSecret) {
  throw new Error("NS_COORDINATOR_SECRET is not set");
}

const store = new LeaseStore({
  filePath: coordinatorStateFile,
  ttlMs: LEASE_TTL_MS,
});
const app = buildCoordinatorApp({ token: coordinatorSecret, store });
const address = await app.listen({
  host: coordinatorHost,
  port: coordinatorPort,
});
console.log(`Coordinator started at ${address}`);
