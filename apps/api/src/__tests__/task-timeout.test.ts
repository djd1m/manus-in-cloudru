import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_TASK_TIMEOUT_MS } from '@manusru/shared';

async function loadConfig(value: string | undefined) {
  vi.stubEnv('FM_ENCRYPTION_KEY', '11'.repeat(32));
  vi.stubEnv('TASK_TIMEOUT_MS', value);
  vi.resetModules();
  return import('../config.js');
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('operator task timeout configuration', () => {
  it('defaults to one hour and accepts inclusive bounds and a custom duration', async () => {
    expect((await loadConfig(undefined)).config.TASK_TIMEOUT_MS).toBe(DEFAULT_TASK_TIMEOUT_MS);
    expect((await loadConfig('60000')).config.TASK_TIMEOUT_MS).toBe(60_000);
    expect((await loadConfig('5400000')).config.TASK_TIMEOUT_MS).toBe(5_400_000);
    expect((await loadConfig('86400000')).config.TASK_TIMEOUT_MS).toBe(86_400_000);
  });

  it.each(['', '0', '-1', '59999', '86400001', '60000.5', '60000junk', '1e6', ' 60000 ', 'Infinity'])
  ('rejects malformed or out-of-range timeout %s at startup', async (value) => {
    await expect(loadConfig(value)).rejects.toThrow('TASK_TIMEOUT_MS');
  });
});
