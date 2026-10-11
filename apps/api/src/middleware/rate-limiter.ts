const DEFAULT_WINDOW_MS = 60_000;
const DEFAULT_MAX_REQUESTS = 10;
const CLEANUP_INTERVAL_MS = 5 * 60_000;

interface RateLimiterOptions {
  windowMs?: number;
  maxRequests?: number;
}

interface WindowEntry {
  count: number;
  windowStart: number;
}

export class RateLimiter {
  private readonly windows = new Map<string, WindowEntry>();
  private readonly windowMs: number;
  private readonly maxRequests: number;
  private cleanupTimer: ReturnType<typeof setInterval> | null = null;

  constructor(options: RateLimiterOptions = {}) {
    this.windowMs = options.windowMs ?? DEFAULT_WINDOW_MS;
    this.maxRequests = options.maxRequests ?? DEFAULT_MAX_REQUESTS;

    this.cleanupTimer = setInterval(() => this.cleanup(), CLEANUP_INTERVAL_MS);
    // Allow the process to exit without waiting for the timer
    if (this.cleanupTimer.unref) {
      this.cleanupTimer.unref();
    }
  }

  isExceeded(clientId: string): boolean {
    const now = Date.now();
    const window = this.windows.get(clientId);

    if (!window || now - window.windowStart >= this.windowMs) {
      return false;
    }

    return window.count >= this.maxRequests;
  }

  increment(clientId: string): void {
    const now = Date.now();
    const window = this.windows.get(clientId);

    if (!window || now - window.windowStart >= this.windowMs) {
      this.windows.set(clientId, { count: 1, windowStart: now });
    } else {
      window.count++;
    }
  }

  getRetryAfter(clientId: string): number {
    const window = this.windows.get(clientId);
    if (!window) return 0;
    const elapsed = Date.now() - window.windowStart;
    return Math.ceil((this.windowMs - elapsed) / 1000);
  }

  cleanup(): void {
    const now = Date.now();
    for (const [clientId, window] of this.windows) {
      if (now - window.windowStart >= this.windowMs * 2) {
        this.windows.delete(clientId);
      }
    }
  }

  destroy(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = null;
    }
  }
}
