import net from "node:net";

export const WATCHDOG_HOST = "100.64.0.1";
export const WATCHDOG_PORT = 443;
export const WATCHDOG_INTERVAL_MS = 60_000;
export const WATCHDOG_FAILURES_BEFORE_ALERT = 2;

export function checkTcp(host: string, port: number, timeoutMs = 5_000): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.connect({ host, port });
    const finish = (ok: boolean) => {
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(timeoutMs);
    socket.once("connect", () => finish(true));
    socket.once("timeout", () => finish(false));
    socket.once("error", () => finish(false));
  });
}

export interface WatchdogOptions {
  check: () => Promise<boolean>;
  onDown: () => Promise<void>;
  intervalMs?: number;
  failuresBeforeAlert?: number;
  logger?: Pick<Console, "error">;
}

export class ReachabilityWatchdog {
  private timer: NodeJS.Timeout | null = null;
  private failures = 0;
  private alerted = false;
  private readonly intervalMs: number;
  private readonly failuresBeforeAlert: number;
  private readonly logger: Pick<Console, "error">;

  constructor(private readonly options: WatchdogOptions) {
    this.intervalMs = options.intervalMs ?? WATCHDOG_INTERVAL_MS;
    this.failuresBeforeAlert =
      options.failuresBeforeAlert ?? WATCHDOG_FAILURES_BEFORE_ALERT;
    this.logger = options.logger ?? console;
  }

  start(): void {
    if (this.timer) {
      return;
    }
    void this.run();
    this.timer = setInterval(() => {
      void this.run();
    }, this.intervalMs);
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  async run(): Promise<void> {
    let ok = false;
    try {
      ok = await this.options.check();
    } catch {
      ok = false;
    }

    if (ok) {
      this.failures = 0;
      this.alerted = false;
      return;
    }

    this.failures += 1;
    if (this.failures < this.failuresBeforeAlert || this.alerted) {
      return;
    }

    try {
      await this.options.onDown();
      this.alerted = true;
    } catch (error) {
      this.logger.error("Watchdog alert delivery failed", error);
    }
  }
}
