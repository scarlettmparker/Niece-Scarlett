export class AlertCooldown {
  private readonly entries = new Map<string, number>();

  constructor(private readonly ttlMs: number) {}

  claim(key: string, now = Date.now()): boolean {
    this.prune(now);
    const expiresAt = this.entries.get(key);
    if (expiresAt !== undefined && expiresAt > now) {
      return false;
    }
    this.entries.set(key, now + Math.max(0, this.ttlMs));
    return true;
  }

  forget(key: string): void {
    this.entries.delete(key);
  }

  private prune(now: number): void {
    for (const [key, expiresAt] of this.entries) {
      if (expiresAt <= now) {
        this.entries.delete(key);
      }
    }
  }
}
