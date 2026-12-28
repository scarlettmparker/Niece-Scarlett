export const WATCHDOG_URL = "http://100.64.0.1/";
export const WATCHDOG_TIMEOUT_MS = 5_000;
export const WATCHDOG_INTERVAL_MS = 60_000;
export const WATCHDOG_FAILURES_BEFORE_ALERT = 2;

/**
 * Checks that windcatcher's tailnet HTTP listener answers a request.
 *
 * @param url the URL to probe
 * @param timeoutMs the request timeout in milliseconds
 * @return whether the request received any HTTP response
 */
export async function checkWindcatcher(
  url: string = WATCHDOG_URL,
  timeoutMs: number = WATCHDOG_TIMEOUT_MS,
): Promise<boolean> {
  try {
    await fetch(url, {
      method: "GET",
      redirect: "manual",
      signal: AbortSignal.timeout(timeoutMs),
    });
    return true;
  } catch {
    return false;
  }
}

export interface WatchdogOptions {
  /**
   * Probes whether the watched host is reachable.
   */
  check: () => Promise<boolean>;
  /**
   * Sends the down alert after the failure threshold is reached.
   */
  onDown: () => Promise<void>;
  /**
   * How often the watchdog runs.
   */
  intervalMs?: number;
  /**
   * How many consecutive failed probes trigger an alert.
   */
  failuresBeforeAlert?: number;
  /**
   * The logger used when alert delivery fails.
   */
  logger?: Pick<Console, "error">;
}

/**
 * Watches an external dependency and emits one down alert per outage.
 */
export class ReachabilityWatchdog {
  private timer: NodeJS.Timeout | null = null;
  private failures = 0;
  private alerted = false;
  private readonly intervalMs: number;
  private readonly failuresBeforeAlert: number;
  private readonly logger: Pick<Console, "error">;

  /**
   * Creates a reachability watchdog.
   *
   * @param options the probe callback, alert action and timing settings
   */
  constructor(private readonly options: WatchdogOptions) {
    this.intervalMs = options.intervalMs ?? WATCHDOG_INTERVAL_MS;
    this.failuresBeforeAlert =
      options.failuresBeforeAlert ?? WATCHDOG_FAILURES_BEFORE_ALERT;
    this.logger = options.logger ?? console;
  }

  /**
   * Runs the first probe and schedules later probes.
   */
  start(): void {
    if (this.timer) {
      return;
    }
    void this.run();
    this.timer = setInterval(() => {
      void this.run();
    }, this.intervalMs);
  }

  /**
   * Stops the scheduled probes.
   */
  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  /**
   * Runs one probe, updates the failure count and alerts on a new outage.
   */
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
