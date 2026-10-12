import { describe, expect, it } from 'vitest';
import { reserveCleanupAttempt } from '../services/cleanup-retry.js';

describe('persisted cleanup retry budget', () => {
  it('backs off each failure and cools down after three attempts', () => {
    const start = new Date('2026-10-12T00:00:00.000Z');
    const first = reserveCleanupAttempt({ cleanupAttemptCount: 0, cleanupNextAttemptAt: null }, start)!;
    expect(first.cleanupAttemptCount).toBe(1);
    expect(reserveCleanupAttempt(first, start)).toBeNull();
    const second = reserveCleanupAttempt(first, first.cleanupNextAttemptAt)!;
    expect(second.cleanupAttemptCount).toBe(2);
    const third = reserveCleanupAttempt(second, second.cleanupNextAttemptAt)!;
    expect(third.cleanupAttemptCount).toBe(3);
    expect(third.cleanupNextAttemptAt.getTime() - third.cleanupAttemptedAt.getTime()).toBe(60_000);
    expect(reserveCleanupAttempt(third, new Date(third.cleanupNextAttemptAt.getTime() - 1))).toBeNull();
    expect(reserveCleanupAttempt(third, third.cleanupNextAttemptAt)?.cleanupAttemptCount).toBe(1);
  });
});
