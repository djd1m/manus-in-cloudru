import { describe, expect, it, vi } from 'vitest';
import { HarnessValidationService } from '../services/harness-validation.js';

describe('validation cleanup after lifecycle persistence failure', () => {
  it('still makes a bounded kill attempt when the database read fails', async () => {
    const kill = vi.fn(async () => {});
    const update = vi.fn(async () => ({}));
    const db = { harnessValidation: { findUniqueOrThrow: vi.fn(async () => { throw new Error('database unavailable'); }), update } };
    const service = new HarnessValidationService(db as never, { create: async () => { throw new Error('unused'); } }, null,
      { asset: null, maxMs: 900000, reason: null });
    await (service as unknown as { cleanupOnce(id: string, sandbox: { sandboxId: string; kill(): Promise<void> }): Promise<void> })
      .cleanupOnce('validation-id', { sandboxId: 'created-id', kill });
    expect(kill).toHaveBeenCalledOnce();
    expect(update).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ cleanupState: 'confirmed' }) }));
  });
  it('still kills after a failed pending-state write', async () => {
    const kill = vi.fn(async () => {});
    const update = vi.fn().mockRejectedValueOnce(new Error('write unavailable')).mockResolvedValue({});
    const db = { harnessValidation: {
      findUniqueOrThrow: vi.fn(async () => ({ cleanupState: 'pending', cleanupAttemptCount: 0, cleanupNextAttemptAt: null })), update,
    } };
    const service = new HarnessValidationService(db as never, { create: async () => { throw new Error('unused'); } }, null,
      { asset: null, maxMs: 900000, reason: null });
    await (service as unknown as { cleanupOnce(id: string, sandbox: { sandboxId: string; kill(): Promise<void> }): Promise<void> })
      .cleanupOnce('validation-id', { sandboxId: 'created-id', kill });
    expect(kill).toHaveBeenCalledOnce();
    expect(update).toHaveBeenCalledTimes(2);
    expect(update).toHaveBeenLastCalledWith(expect.objectContaining({ data: expect.objectContaining({ cleanupState: 'confirmed' }) }));
  });
});
