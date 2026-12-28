/**
 * Tracks alert keys for a fixed cooldown window.
 */
export class AlertCooldown {
  private readonly entries = new Map<string, number>();

  /**
   * Creates a cooldown tracker.
   *
   * @param ttlMs how long a claimed key remains suppressed
   */
  constructor(private readonly ttlMs: number) {}

  /**
   * Claims a key when its previous cooldown has expired.
   *
   * @param key the alert deduplication key
   * @param now the current epoch time in milliseconds
   * @return whether the caller may send the alert
   */
  claim(key: string, now = Date.now()): boolean {
    this.prune(now);
    const expiresAt = this.entries.get(key);
    if (expiresAt !== undefined && expiresAt > now) {
      return false;
    }
    this.entries.set(key, now + Math.max(0, this.ttlMs));
    return true;
  }

  /**
   * Releases a previously claimed key after a failed delivery.
   *
   * @param key the alert deduplication key
   */
  forget(key: string): void {
    this.entries.delete(key);
  }

  /**
   * Removes expired cooldown entries.
   *
   * @param now the current epoch time in milliseconds
   */
  private prune(now: number): void {
    for (const [key, expiresAt] of this.entries) {
      if (expiresAt <= now) {
        this.entries.delete(key);
      }
    }
  }
}
