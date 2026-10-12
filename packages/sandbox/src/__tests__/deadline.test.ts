import { describe, expect, it } from 'vitest';
import { withinDeadline } from '../deadline.js';

describe('withinDeadline', () => {
  it('does not start lazy work after expiry', async () => {
    let started = false;
    await expect(withinDeadline(async () => { started = true; }, Date.now() - 1)).rejects.toThrow('deadline');
    expect(started).toBe(false);
  });

  it('observes an already-started rejection when the deadline has expired', async () => {
    const unhandled: unknown[] = [];
    const onUnhandled = (error: unknown) => unhandled.push(error);
    process.on('unhandledRejection', onUnhandled);
    try {
      const work = Promise.reject(new Error('late rejection'));
      await expect(withinDeadline(work, Date.now() - 1)).rejects.toThrow('deadline');
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(unhandled).toEqual([]);
    } finally { process.off('unhandledRejection', onUnhandled); }
  });
});
