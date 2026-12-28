import { timingSafeEqual } from "node:crypto";
import Fastify, {
  type FastifyInstance,
  type FastifyReply,
  type FastifyRequest,
} from "fastify";
import {
  MAX_INSTANCE_ID_LENGTH,
  type LeaseRequest,
  type LeaseStore,
} from "./lease-store.js";

export interface CoordinatorAppOptions {
  /**
   * The shared secret required in the Authorization header.
   */
  token: string;
  /**
   * The store that owns the lease state.
   */
  store: LeaseStore;
}

/**
 * Compares the configured secret with a request header in constant time.
 *
 * @param expected the configured secret
 * @param provided the bearer token from the request
 * @return whether the provided token matches
 */
function tokenMatches(expected: string, provided: string | undefined): boolean {
  if (!expected || !provided) {
    return false;
  }
  const expectedBuffer = Buffer.from(expected);
  const providedBuffer = Buffer.from(provided);
  if (expectedBuffer.length !== providedBuffer.length) {
    return false;
  }
  return timingSafeEqual(expectedBuffer, providedBuffer);
}

/**
 * Parses a lease request body.
 *
 * @param body the raw request body
 * @return the parsed request, or null when a field is missing or invalid
 */
function parseLeaseRequest(body: unknown): LeaseRequest | null {
  if (typeof body !== "object" || body === null) {
    return null;
  }
  const record = body as Record<string, unknown>;
  if (typeof record.instanceId !== "string") {
    return null;
  }
  if (
    record.instanceId.length === 0 ||
    record.instanceId.length > MAX_INSTANCE_ID_LENGTH
  ) {
    return null;
  }
  if (record.mode !== "prod" && record.mode !== "dev") {
    return null;
  }
  return { instanceId: record.instanceId, mode: record.mode };
}

/**
 * Builds the Fastify app that hands out the Discord gateway lease.
 *
 * @param options the shared secret and lease store
 * @return the configured coordinator Fastify app
 */
export function buildCoordinatorApp(
  options: CoordinatorAppOptions,
): FastifyInstance {
  const app = Fastify({ logger: false, bodyLimit: 4096 });

  /**
   * Rejects lease requests without the shared secret.
   *
   * @param request the incoming Fastify request
   * @param reply the Fastify reply
   */
  const authorize = async (
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<void> => {
    const header = request.headers.authorization;
    const provided =
      typeof header === "string" && header.startsWith("Bearer ")
        ? header.slice("Bearer ".length)
        : undefined;
    if (!tokenMatches(options.token, provided)) {
      await reply.code(401).send({ ok: false, error: "unauthorized" });
    }
  };

  app.get("/health", async () => ({ ok: true }));

  app.post(
    "/lease/acquire",
    { preHandler: authorize },
    async (request, reply) => {
      const lease = parseLeaseRequest(request.body);
      if (!lease) {
        return reply
          .code(400)
          .send({ ok: false, error: "invalid request" });
      }
      return options.store.acquire(lease);
    },
  );

  app.post(
    "/lease/renew",
    { preHandler: authorize },
    async (request, reply) => {
      const lease = parseLeaseRequest(request.body);
      if (!lease) {
        return reply
          .code(400)
          .send({ ok: false, error: "invalid request" });
      }
      return options.store.renew(lease);
    },
  );

  app.post(
    "/lease/release",
    { preHandler: authorize },
    async (request, reply) => {
      const lease = parseLeaseRequest(request.body);
      if (!lease) {
        return reply
          .code(400)
          .send({ ok: false, error: "invalid request" });
      }
      options.store.release(lease);
      return { ok: true };
    },
  );

  return app;
}
