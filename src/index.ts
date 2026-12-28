import {
  Client,
  Collection,
  GatewayIntentBits,
  type Interaction,
  type Message,
} from "discord.js";
import {
  handleListPage,
  handleListSelect,
  isTextListId,
  isTextListSelectId,
} from "~/components/text-list.js";
import {
  TEXT_VIEWER_PREFIX,
  handleViewerButton,
} from "~/components/text-viewer.js";
import {
  handleAnnotationListPage,
  isAnnotationListId,
} from "~/components/annotation-list.js";
import type { ClientType } from "~/types/client.js";
import type { Command } from "~/types/command.js";
import { loadCommands } from "~/utils/load-commands.js";
import { resolveIntent, type CommandIntent } from "~/utils/intents.js";
import { canRun, refundRateLimit, reserveRateLimit } from "~/utils/access.js";
import {
  effectiveCommandConfig,
  rateLimitFor,
} from "~/utils/command-config.js";
import { resolvePageData } from "~/utils/page-data.js";
import { registerCommands } from "~/utils/register-commands.js";

const PREFIXES = ["niece scarlett", "ns"];

/**
 * Extracts the command content after the first matching prefix.
 *
 * @param content the message content
 * @return the content after the prefix, or null when no prefix matches
 */
function stripPrefix(content: string): string | null {
  const lower = content.toLowerCase();
  for (const prefix of PREFIXES) {
    if (lower.startsWith(prefix)) {
      return content.slice(prefix.length).trim();
    }
  }
  return null;
}

/**
 * Reserves a rate-limit token and checks permission before a command runs.
 *
 * The token is refunded when the command's fetch fails (see settleRateLimit)
 * or when the permission check denies the invocation.
 *
 * @param userId the requesting user's id
 * @param command the command being invoked
 * @param channelId the discord channel id
 * @param deny how to refuse the invocation
 * @return whether execution may proceed
 */
async function assertCommandAccess(
  userId: string,
  command: Command,
  channelId: string,
  deny: (content: string) => Promise<unknown>,
): Promise<boolean> {
  const config = await effectiveCommandConfig(command);
  const rateLimit = rateLimitFor(config, channelId);
  if (rateLimit) {
    if (rateLimit.capacity === 0) {
      await deny("This command is not available in this channel.");
      return false;
    }
    const result = reserveRateLimit(
      `${userId}:${command.name}:${channelId}`,
      rateLimit.capacity,
      rateLimit.refillPerSecond,
    );
    if (!result.allowed) {
      await deny(`You're going too fast. Try again in ${result.retryAfter}s.`);
      return false;
    }
  }
  if (config.permission && !(await canRun(userId, config.permission))) {
    if (rateLimit) {
      refundRateLimit(
        `${userId}:${command.name}:${channelId}`,
        rateLimit.capacity,
        rateLimit.refillPerSecond,
      );
    }
    await deny("You don't have permission to run this command.");
    return false;
  }
  return true;
}

/**
 * Refunds the reserved token when the command's fetch failed.
 *
 * @param command the command that ran
 * @param userId the requesting user's id
 * @param channelId the discord channel id
 * @param ok whether the command's fetch succeeded
 */
async function settleRateLimit(
  command: Command,
  userId: string,
  channelId: string,
  ok: boolean | void,
) {
  const config = await effectiveCommandConfig(command);
  const rateLimit = rateLimitFor(config, channelId);
  if (rateLimit && !ok) {
    refundRateLimit(
      `${userId}:${command.name}:${channelId}`,
      rateLimit.capacity,
      rateLimit.refillPerSecond,
    );
  }
}

export interface DiscordClientOptions {
  /**
   * Whether the client should handle new Discord events.
   */
  isActive: () => boolean;
  /**
   * Tracks an async event handler until it settles.
   */
  track: <T>(work: () => Promise<T>) => Promise<T>;
}

/**
 * Handles a prefixed Discord message.
 *
 * @param client the Discord client that received the message
 * @param message the incoming message
 */
async function handleMessage(
  client: ClientType,
  message: Message,
): Promise<void> {
  // because why would the bot do that
  if (message.author.bot) return;

  const rest = stripPrefix(message.content);
  if (rest === null) return;

  let matched = matchCommand(client.commands, rest);
  if (!matched) {
    matched = await matchIntent(client.commands, rest);
  }

  // command isn't real anyway hence we say nothing
  if (!matched) return;

  try {
    const allowed = await assertCommandAccess(
      message.author.id,
      matched.command,
      message.channelId,
      (content) => message.reply(content),
    );
    if (allowed) {
      const ok = await matched.command.messageExecute(
        message,
        matched.args,
        matched.intent,
      );
      settleRateLimit(
        matched.command,
        message.author.id,
        message.channelId,
        ok,
      );
    }
  } catch (err) {
    console.error(err);
    await message.reply("There was an error executing this command.");
  }
}

/**
 * Handles a slash command or message component interaction.
 *
 * @param client the Discord client that received the interaction
 * @param interaction the incoming interaction
 */
async function handleInteraction(
  client: ClientType,
  interaction: Interaction,
): Promise<void> {
  try {
    if (interaction.isChatInputCommand()) {
      const command = client.commands.get(interaction.commandName);
      if (command?.interactionExecute) {
        const allowed = await assertCommandAccess(
          interaction.user.id,
          command,
          interaction.channelId,
          (content) => interaction.reply({ content, ephemeral: true }),
        );
        if (allowed) {
          const ok = await command.interactionExecute(interaction);
          settleRateLimit(
            command,
            interaction.user.id,
            interaction.channelId,
            ok,
          );
        }
      }
      return;
    }

    if (interaction.isButton()) {
      if (interaction.customId.startsWith(TEXT_VIEWER_PREFIX)) {
        await handleViewerButton(interaction);
      } else if (isAnnotationListId(interaction.customId)) {
        await handleAnnotationListPage(interaction);
      } else if (isTextListId(interaction.customId)) {
        await handleListPage(interaction);
      }
      return;
    }

    if (
      interaction.isStringSelectMenu() &&
      isTextListSelectId(interaction.customId)
    ) {
      await handleListSelect(interaction);
    }
  } catch (err) {
    console.error(err);
    if (interaction.isRepliable()) {
      await interaction
        .reply({
          content: "There was an error executing this command.",
          ephemeral: true,
        })
        .catch(() => {});
    }
  }
}

/**
 * Creates a Discord client without logging in.
 *
 * @param options callbacks that gate and track Discord event handlers
 * @return the configured Discord client
 *
 * @note I originally wrote this bot in C++ using DPP,
 * hence the random "dpp" comments here. Not sure why
 * I haven't removed it. Don't want to out of pride now.
 */
export async function createDiscordClient(
  options: DiscordClientOptions,
): Promise<ClientType> {
  const client = new Client({
    intents: [
      // dpp default intents
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages,
      // dpp i_message_content
      GatewayIntentBits.MessageContent,
      // dpp i_guild_member
      GatewayIntentBits.GuildMembers,
    ],
  }) as ClientType;

  // Load commands
  const commands = await loadCommands();
  client.commands = new Collection<string, Command>();

  for (const command of commands) {
    // store by name
    client.commands.set(command.name, command);

    // store by aliases
    if (command.aliases) {
      for (const alias of command.aliases) {
        client.commands.set(alias, command);
      }
    }
  }

  /**
   * Bot client ready.
   */
  client.on("clientReady", (c) => {
    if (!options.isActive()) return;
    console.log(`${c.user.username} is online.`);
    registerCommands(client).catch((err) =>
      console.error("Failed to register slash commands", err),
    );
  });

  /**
   * Handle message replies (commands are from messages).
   */
  client.on("messageCreate", (message: Message) => {
    if (!options.isActive()) return;
    void options
      .track(() => handleMessage(client, message))
      .catch((err) => console.error(err));
  });

  /**
   * Handle slash commands and their message components.
   */
  client.on("interactionCreate", (interaction: Interaction) => {
    if (!options.isActive()) return;
    void options
      .track(() => handleInteraction(client, interaction))
      .catch((err) => console.error(err));
  });

  return client;
}

interface MatchedCommand {
  /**
   * Matched command from the registry.
   */
  command: Command;
  /**
   * Arguments after the command name.
   */
  args: string[];
  /**
   * Intent that matched the command, if any.
   */
  intent?: CommandIntent;
}

/**
 * Resolves the command and its arguments from a prefixed message.
 *
 * @param commands the command registry keyed by name and alias
 * @param content the message content after the prefix
 */
function matchCommand(
  commands: Collection<string, Command>,
  content: string,
): MatchedCommand | null {
  const lower = content.toLowerCase();
  let best: { command: Command; key: string } | null = null;

  for (const [key, command] of commands) {
    const keyLower = key.toLowerCase();
    if (lower === keyLower || lower.startsWith(keyLower + " ")) {
      if (!best || keyLower.length > best.key.length) {
        best = { command, key: keyLower };
      }
    }
  }

  if (!best) return null;
  const rest = content.slice(best.key.length).trim();
  return {
    command: best.command,
    args: rest.length > 0 ? rest.split(/\s+/) : [],
  };
}

/**
 * Resolves a prefixed message to a command via its intent word cloud.
 *
 * @param commands the command registry keyed by name and alias
 * @param content the message content after the prefix
 * @return the matched command, or null when no intent matches
 */
async function matchIntent(
  commands: Collection<string, Command>,
  content: string,
): Promise<MatchedCommand | null> {
  try {
    const intents = await resolvePageData<CommandIntent[]>(
      "intents",
      "command-intents",
    );
    const intent = resolveIntent(content, intents);
    if (!intent) {
      return null;
    }
    const command = commands.get(intent.command);
    if (!command) {
      return null;
    }
    return { command, args: [content], intent };
  } catch {
    return null;
  }
}
