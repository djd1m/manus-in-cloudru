import { describe, expect, it, vi } from 'vitest';
import { HarnessValidationService } from '../services/harness-validation.js';

describe('validation cleanup after lifecycle persistence failure', () => {
  it('still makes a bounded kill attempt when the database read fails', async () => {
    const kill = vi.fn(async () => {});
    const updateMany = vi.fn(async () => ({ count: 1 }));
    const db = { harnessValidation: {
      findUniqueOrThrow: vi.fn(async () => { throw new Error('database unavailable'); }), updateMany,
    } };
    const service = new HarnessValidationService(db as never, { create: async () => { throw new Error('unused'); } }, null,
      { asset: null, maxMs: 900000, reason: null });
    await (service as unknown as { cleanupOnce(id: string, sandbox: { sandboxId: string; kill(): Promise<void> }): Promise<void> })
      .cleanupOnce('validation-id', { sandboxId: 'created-id', kill });
    expect(kill).toHaveBeenCalledOnce();
    expect(updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ id: 'validation-id' }),
      data: expect.objectContaining({ sandboxId: 'created-id', createOutcome: 'known', cleanupState: 'confirmed' }),
    }));
  });
  it('still kills after a failed pending-state write', async () => {
    const kill = vi.fn(async () => {});
    const update = vi.fn(async () => { throw new Error('write unavailable'); });
    const updateMany = vi.fn(async () => ({ count: 1 }));
    const db = { harnessValidation: {
      findUniqueOrThrow: vi.fn(async () => ({ cleanupState: 'pending', cleanupAttemptCount: 0, cleanupNextAttemptAt: null })),
      update, updateMany,
    } };
    const service = new HarnessValidationService(db as never, { create: async () => { throw new Error('unused'); } }, null,
      { asset: null, maxMs: 900000, reason: null });
    await (service as unknown as { cleanupOnce(id: string, sandbox: { sandboxId: string; kill(): Promise<void> }): Promise<void> })
      .cleanupOnce('validation-id', { sandboxId: 'created-id', kill });
    expect(kill).toHaveBeenCalledOnce();
    expect(update).toHaveBeenCalledOnce();
    expect(update).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ cleanupState: 'pending' }) }));
    expect(updateMany).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ sandboxId: 'created-id', createOutcome: 'known', cleanupState: 'confirmed' }),
    }));
  });
  it('retains the known ID and cleanup outcome after a temporary database write failure', async () => {
    const kill = vi.fn(async () => { throw new Error('kill unavailable'); });
    const row = { sandboxId: null as string | null, createOutcome: 'pending', cleanupState: 'unknown' };
    const updateMany = vi.fn().mockRejectedValueOnce(new Error('database unavailable'))
      .mockImplementation(async ({ data }: { data: Partial<typeof row> }) => { Object.assign(row, data); return { count: 1 }; });
    const db = { harnessValidation: {
      findUniqueOrThrow: vi.fn(async () => { throw new Error('database unavailable'); }), updateMany,
    } };
    const service = new HarnessValidationService(db as never, { create: async () => { throw new Error('unused'); } }, null,
      { asset: null, maxMs: 900000, reason: null });
    const internal = service as unknown as {
      cleanupOnce(id: string, sandbox: { sandboxId: string; kill(): Promise<void> }): Promise<void>;
      flushLateIdentity(): Promise<void>;
    };
    await expect(internal.cleanupOnce('validation-id', { sandboxId: 'created-id', kill }))
      .rejects.toThrow('database unavailable');
    expect(kill).toHaveBeenCalledOnce();
    await internal.flushLateIdentity();
    expect(updateMany).toHaveBeenLastCalledWith(expect.objectContaining({
      data: expect.objectContaining({ sandboxId: 'created-id', createOutcome: 'known', cleanupState: 'failed' }),
    }));
    expect(row).toMatchObject({ sandboxId: 'created-id', createOutcome: 'known', cleanupState: 'failed' });
  });
});
