import { REST, Routes, type RESTPostAPIChannelMessageJSONBody } from "discord.js";
import { renderAlertMessage } from "./render.js";
import type { Alert, AlertSender } from "./types.js";

const RETRY_ATTEMPTS = 3;
const RETRY_DELAY_MS = 500;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function statusOf(error: unknown): number | undefined {
  if (typeof error === "object" && error !== null && "status" in error) {
    const status = (error as { status?: unknown }).status;
    if (typeof status === "number") {
      return status;
    }
  }
  return undefined;
}

function shouldRetry(error: unknown): boolean {
  const status = statusOf(error);
  return status === undefined || status === 429 || status >= 500;
}

async function withRetry<T>(operation: () => Promise<T>): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < RETRY_ATTEMPTS; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (attempt === RETRY_ATTEMPTS - 1 || !shouldRetry(error)) {
        throw error;
      }
      await sleep(RETRY_DELAY_MS * (attempt + 1));
    }
  }
  throw lastError;
}

export interface DiscordAlertSenderOptions {
  token: string;
  channelId: string;
  userId: string;
  guildId: string;
  rest?: Pick<REST, "get" | "post">;
}

export class DiscordAlertSender implements AlertSender {
  private readonly rest: Pick<REST, "get" | "post">;

  constructor(private readonly options: DiscordAlertSenderOptions) {
    this.rest =
      options.rest ?? new REST({ version: "10" }).setToken(options.token);
  }

  async validate(): Promise<void> {
    if (!this.options.token) {
      throw new Error("BOT_TOKEN is not set");
    }
    if (!this.options.guildId) {
      throw new Error("DISCORD_GUILD_ID is not set");
    }
    if (!this.options.channelId) {
      throw new Error("Alert channel is not configured");
    }
    if (!this.options.userId) {
      throw new Error("Alert user is not configured");
    }

    const channel = (await withRetry(() =>
      this.rest.get(Routes.channel(this.options.channelId)),
    )) as { guild_id?: string };

    if (channel.guild_id !== this.options.guildId) {
      throw new Error(
        `Alert channel ${this.options.channelId} is not in guild ${this.options.guildId}`,
      );
    }
  }

  async send(alert: Alert): Promise<void> {
    if (!this.options.channelId || !this.options.userId) {
      throw new Error("Alert channel and user must be configured");
    }
    const body = renderAlertMessage(
      alert,
      this.options.userId,
    ) as unknown as RESTPostAPIChannelMessageJSONBody;
    await withRetry(() =>
      this.rest.post(Routes.channelMessages(this.options.channelId), { body }),
    );
  }
}

export class DryRunAlertSender implements AlertSender {
  constructor(
    private readonly userId: string,
    private readonly log: (message: string) => void = console.log,
  ) {}

  async validate(): Promise<void> {
    if (!this.userId) {
      throw new Error("Alert user is not configured");
    }
  }

  async send(alert: Alert): Promise<void> {
    this.log(
      `[alerts dry-run] ${JSON.stringify(renderAlertMessage(alert, this.userId))}`,
    );
  }
}
