import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { RateLimiter } from '../middleware/rate-limiter.js';

describe('RateLimiter', () => {
  let limiter: RateLimiter;

  beforeEach(() => {
    limiter = new RateLimiter({ windowMs: 60_000, maxRequests: 3 });
  });

  afterEach(() => {
    limiter.destroy();
  });

  it('allows requests under the limit', () => {
    expect(limiter.isExceeded('client-1')).toBe(false);
  });

  it('allows up to maxRequests', () => {
    limiter.increment('client-1');
    limiter.increment('client-1');
    limiter.increment('client-1');
    expect(limiter.isExceeded('client-1')).toBe(true);
  });

  it('does not exceed before reaching max', () => {
    limiter.increment('client-1');
    limiter.increment('client-1');
    expect(limiter.isExceeded('client-1')).toBe(false);
  });

  it('tracks clients independently', () => {
    limiter.increment('client-1');
    limiter.increment('client-1');
    limiter.increment('client-1');
    expect(limiter.isExceeded('client-1')).toBe(true);
    expect(limiter.isExceeded('client-2')).toBe(false);
  });

  it('resets after window expires', () => {
    limiter.increment('client-1');
    limiter.increment('client-1');
    limiter.increment('client-1');
    expect(limiter.isExceeded('client-1')).toBe(true);

    // Advance time past window
    vi.useFakeTimers();
    vi.advanceTimersByTime(61_000);
    expect(limiter.isExceeded('client-1')).toBe(false);
    vi.useRealTimers();
  });

  it('returns retryAfter in seconds', () => {
    limiter.increment('client-1');
    const retryAfter = limiter.getRetryAfter('client-1');
    expect(retryAfter).toBeGreaterThan(0);
    expect(retryAfter).toBeLessThanOrEqual(60);
  });

  it('returns 0 retryAfter for unknown client', () => {
    expect(limiter.getRetryAfter('unknown')).toBe(0);
  });

  it('cleanup removes stale entries', () => {
    limiter.increment('client-1');
    vi.useFakeTimers();
    vi.advanceTimersByTime(121_000); // 2x window
    limiter.cleanup();
    // After cleanup, client should be treated as new
    expect(limiter.isExceeded('client-1')).toBe(false);
    vi.useRealTimers();
  });
});
