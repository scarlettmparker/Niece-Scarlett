import Fastify, {
  type FastifyInstance,
  type RouteHandlerMethod,
} from "fastify";
import { pageDataRpcHandler } from "@sun/ssr";
import {
  mutationPostHandler,
  type SunReply,
  type SunRequest,
} from "@sun/ssr/server";
import { host, port } from "~/config.js";
import { registerAll } from "~/registrations.js";

/**
 * Bridges a Sun request handler onto Fastify's route-handler type.
 */
const asRouteHandler = (
  handler: (request: SunRequest, reply: SunReply) => Promise<void>,
): RouteHandlerMethod => handler as unknown as RouteHandlerMethod;

/**
 * Builds the Fastify app exposing the page-data and mutation RPC routes.
 */
export function buildApp(): FastifyInstance {
  const app = Fastify({ logger: false });

  app.get("/health", async () => ({ ok: true }));
  app.post("/__page-data", asRouteHandler(pageDataRpcHandler()));
  app.route({
    method: "POST",
    url: "/*",
    handler: asRouteHandler(mutationPostHandler()),
  });

  return app;
}

/**
 * Registers the loaders and starts the Fastify server.
 *
 * @return the address the server is listening on
 */
export async function startServer(): Promise<string> {
  registerAll();
  const app = buildApp();
  const address = await app.listen({ port, host });
  console.log(`Server started at ${address}`);
  return address;
}
