import { timingSafeEqual } from "node:crypto";
import Fastify, {
  type FastifyInstance,
  type FastifyReply,
  type FastifyRequest,
} from "fastify";
import {
  alertDryRun,
  alertHost,
  alertPort,
  alertSharedSecret,
  botToken,
  guildId,
} from "~/config.js";
import {
  ALERT_CHANNEL_ID,
  ALERT_COOLDOWN_MS,
  ALERT_USER_ID,
} from "./constants.js";
import { AlertCooldown } from "./dedupe.js";
import { DiscordAlertSender, DryRunAlertSender } from "./discord.js";
import { parseGrafanaAlerts, parseKumaAlert } from "./parse.js";
import {
  AlertPayloadError,
  type Alert,
  type AlertSender,
} from "./types.js";
import {
  ReachabilityWatchdog,
  WATCHDOG_HOST,
  WATCHDOG_PORT,
  checkTcp,
} from "./watchdog.js";

export interface AlertServerOptions {
  token: string;
  cooldownMs: number;
  sender: AlertSender;
  now?: () => number;
  getReadiness?: () => string | null;
  logger?: Pick<Console, "error">;
}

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

export function buildAlertApp(options: AlertServerOptions): FastifyInstance {
  const app = Fastify({ logger: false, bodyLimit: 32 * 1024 });
  const cooldown = new AlertCooldown(options.cooldownMs);
  const now = options.now ?? Date.now;
  const logger = options.logger ?? console;

  const authorize = async (
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<void> => {
    const header = request.headers["x-alert-token"];
    const token = typeof header === "string" ? header : undefined;
    if (!tokenMatches(options.token, token)) {
      await reply.code(401).send({ ok: false, error: "unauthorized" });
    }
  };

  async function dispatch(
    alerts: Alert[],
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    let sent = 0;
    let skipped = 0;
    for (const alert of alerts) {
      if (!cooldown.claim(alert.key, now())) {
        skipped += 1;
        continue;
      }
      try {
        await options.sender.send(alert);
        sent += 1;
      } catch (error) {
        cooldown.forget(alert.key);
        logger.error("Alert delivery failed", error);
        return reply.code(502).send({
          ok: false,
          error: "delivery failed",
          matched: alerts.length,
          sent,
          skipped,
        });
      }
    }
    return reply
      .code(202)
      .send({ ok: true, matched: alerts.length, sent, skipped });
  }

  app.get("/health", async (_request, reply) => {
    const readinessError = options.getReadiness?.() ?? null;
    if (readinessError) {
      return reply.code(503).send({ ok: false, error: readinessError });
    }
    return { ok: true };
  });

  app.post(
    "/alerts/kuma",
    { preHandler: authorize },
    async (request, reply) => {
      try {
        const alerts = parseKumaAlert(request.body);
        return await dispatch(alerts, reply);
      } catch (error) {
        if (error instanceof AlertPayloadError) {
          return reply
            .code(400)
            .send({ ok: false, error: error.message });
        }
        throw error;
      }
    },
  );

  app.post(
    "/alerts/grafana",
    { preHandler: authorize },
    async (request, reply) => {
      try {
        const alerts = parseGrafanaAlerts(request.body);
        return await dispatch(alerts, reply);
      } catch (error) {
        if (error instanceof AlertPayloadError) {
          return reply
            .code(400)
            .send({ ok: false, error: error.message });
        }
        throw error;
      }
    },
  );

  return app;
}

export interface RunningAlertServer {
  app: FastifyInstance;
  address: string;
}

export async function startAlertServer(): Promise<RunningAlertServer> {
  let readinessError: string | null = null;
  if (!alertSharedSecret) {
    readinessError = "ALERT_SHARED_SECRET is not set";
  }

  const sender: AlertSender = alertDryRun
    ? new DryRunAlertSender(ALERT_USER_ID)
    : new DiscordAlertSender({
        token: botToken,
        channelId: ALERT_CHANNEL_ID,
        userId: ALERT_USER_ID,
        guildId,
      });

  if (!readinessError) {
    try {
      await sender.validate();
    } catch (error) {
      readinessError =
        error instanceof Error ? error.message : String(error);
      console.error(`Alert sender validation failed: ${readinessError}`);
    }
  }

  const app = buildAlertApp({
    token: alertSharedSecret,
    cooldownMs: ALERT_COOLDOWN_MS,
    sender,
    getReadiness: () => readinessError,
  });

  const address = await app.listen({ host: alertHost, port: alertPort });
  console.log(`Alert server started at ${address}`);

  if (!readinessError) {
    const watchdog = new ReachabilityWatchdog({
      check: () => checkTcp(WATCHDOG_HOST, WATCHDOG_PORT),
      onDown: async () => {
        await sender.send({
          source: "watchdog",
          key: "watchdog:windcatcher",
          name: "Windcatcher",
          severity: "critical",
          summary: "Windcatcher is unreachable over the tailnet",
        });
      },
    });
    watchdog.start();
  }

  return { app, address };
}
