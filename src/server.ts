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

export interface ServerStatus {
  /**
   * The instance mode handling the gateway lease.
   */
  mode: string;
  /**
   * The current Discord gateway state.
   */
  gateway: string;
}

export interface RunningServer {
  /**
   * The running Fastify instance.
   */
  app: FastifyInstance;
  /**
   * The address the server is listening on.
   */
  address: string;
}

/**
 * Bridges a Sun request handler onto Fastify's route-handler type.
 */
const asRouteHandler = (
  handler: (request: SunRequest, reply: SunReply) => Promise<void>,
): RouteHandlerMethod => handler as unknown as RouteHandlerMethod;

/**
 * Builds the Fastify app exposing the page-data and mutation RPC routes.
 *
 * @param getStatus optional provider for gateway health details
 * @return the configured Fastify app
 */
export function buildApp(
  getStatus?: () => ServerStatus,
): FastifyInstance {
  const app = Fastify({ logger: false });

  app.get("/health", async () => {
    const status = getStatus?.();
    if (status) {
      return { ok: true, ...status };
    }
    return { ok: true };
  });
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
 * @param getStatus optional provider for gateway health details
 * @return the running Fastify app and its listen address
 */
export async function startServer(
  getStatus?: () => ServerStatus,
): Promise<RunningServer> {
  registerAll();
  const app = buildApp(getStatus);
  const address = await app.listen({ port, host });
  console.log(`Server started at ${address}`);
  return { app, address };
}
