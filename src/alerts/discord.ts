import { REST, Routes } from "discord.js";
import { renderAlertMessage } from "./render.js";
import type { Alert, AlertSender } from "./types.js";

export interface DiscordAlertSenderOptions {
  /**
   * The Discord bot token used for REST requests.
   */
  token: string;
  /**
   * The channel that receives alerts.
   */
  channelId: string;
  /**
   * The Discord user mentioned in every alert.
   */
  userId: string;
  /**
   * The guild that must own the alert channel.
   */
  guildId: string;
  /**
   * An optional REST client for tests.
   */
  rest?: Pick<REST, "get" | "post">;
}

/**
 * Sends alerts as the Niece Scarlett Discord bot.
 */
export class DiscordAlertSender implements AlertSender {
  private readonly rest: Pick<REST, "get" | "post">;

  /**
   * Creates a sender backed by the Discord REST API.
   *
   * @param options the bot token, channel, user and guild settings
   */
  constructor(private readonly options: DiscordAlertSenderOptions) {
    this.rest =
      options.rest ??
      new REST({ version: "10", retries: 3 }).setToken(options.token);
  }

  /**
   * Checks that the bot token is set and the alert channel belongs to the guild.
   */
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

    const channel = (await this.rest.get(
      Routes.channel(this.options.channelId),
    )) as { guild_id?: string };

    if (channel.guild_id !== this.options.guildId) {
      throw new Error(
        `Alert channel ${this.options.channelId} is not in guild ${this.options.guildId}`,
      );
    }
  }

  /**
   * Posts an alert message to the alert channel.
   *
   * @param alert the normalized alert to send
   */
  async send(alert: Alert): Promise<void> {
    if (!this.options.channelId || !this.options.userId) {
      throw new Error("Alert channel and user must be configured");
    }
    const body = renderAlertMessage(alert, this.options.userId);
    await this.rest.post(Routes.channelMessages(this.options.channelId), {
      body: body as never,
    });
  }
}

/**
 * Logs alert messages without calling Discord.
 */
export class DryRunAlertSender implements AlertSender {
  /**
   * Creates a dry-run sender.
   *
   * @param userId the Discord user id to mention
   * @param log the output function used for messages
   */
  constructor(
    private readonly userId: string,
    private readonly log: (message: string) => void = console.log,
  ) {}

  /**
   * Checks that the mention user is present.
   */
  async validate(): Promise<void> {
    if (!this.userId) {
      throw new Error("Alert user is not configured");
    }
  }

  /**
   * Logs the rendered discord payload instead of sending it.
   *
   * @param alert the normalized alert to send
   */
  async send(alert: Alert): Promise<void> {
    this.log(
      `[alerts dry-run] ${JSON.stringify(renderAlertMessage(alert, this.userId))}`,
    );
  }
}
