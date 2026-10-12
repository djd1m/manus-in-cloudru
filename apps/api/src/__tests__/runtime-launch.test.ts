import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@manusru/db';
import { SandboxManager, type E2BSandbox } from '@manusru/sandbox';
import { vi } from 'vitest';
import type { Logger } from 'pino';
import { FmSettingsService } from '../services/fm-settings.js';
import { HarnessLibrary } from '../services/harness-library.js';
import { authorizeRuntimeLaunch, ownerRuntimeSetting, RuntimeUnavailable, startPersonalCheck } from '../services/runtime-admission.js';
import { testProbeSnapshot, testRuntimeAsset as asset, testRuntimeConfig as config } from './personal-runtime-fixture.js';

const db = new PrismaClient();
const fm = new FmSettingsService(db, '44'.repeat(32));
const users: string[] = [];
async function owner(ready: boolean) {
  const user = await db.user.create({ data: { email: `${randomUUID()}@test.example`, name: 'Launch test' } });
  users.push(user.id);
  await new HarnessLibrary(db).list(user.id);
  await fm.put(user.id, 'first-key', 'MiniMaxAI/MiniMax-M2.5');
  const setting = await db.$transaction((tx) => ownerRuntimeSetting(tx, user.id));
  if (ready) {
    const credential = await db.fmSettings.findUniqueOrThrow({ where: { userId: user.id } });
    const checkId = randomUUID();
    const task = await db.task.create({ data: { userId: user.id, purpose: 'runtime_validation', inputText: 'probe fixture',
      status: 'completed', cleanupState: 'confirmed', executionSnapshot: testProbeSnapshot(checkId, setting.settingsVersion,
        credential.configurationGeneration, credential.model) } });
    const check = await db.personalRuntimeValidation.create({ data: { id: checkId, userId: user.id, runtimeId: 'claude',
      taskId: task.id, settingsVersion: setting.settingsVersion, configurationGeneration: credential.configurationGeneration,
      modelId: credential.model, status: 'succeeded', checkedAt: new Date() } });
    await db.userRuntimeSetting.update({ where: { userId_runtimeId: { userId: user.id, runtimeId: 'claude' } }, data: { latestCheckId: check.id } });
  }
  return user.id;
}
const input = (userId: string) => ({ userId, text: 'selected source task', template: null,
  executionMode: 'live' as const, selection: {}, templateReference: asset.selector, modelId: '', preparationAvailable: true });

describe.skipIf(process.env.RUN_DB_TESTS !== '1')('runtime launch authorization with PostgreSQL', () => {
  beforeAll(async () => { await db.$connect(); });
  afterAll(async () => { await db.task.deleteMany({ where: { userId: { in: users } } });
    await db.user.deleteMany({ where: { id: { in: users } } }); await db.$disconnect(); });

  it('refuses an unchecked account and creates only a private internal probe', async () => {
    const id = await owner(false);
    await expect(authorizeRuntimeLaunch(db, fm, input(id), config)).rejects.toBeInstanceOf(RuntimeUnavailable);
    const probe = await startPersonalCheck(db, fm, id, 1, asset.selector, config);
    expect(probe.task.purpose).toBe('runtime_validation');
    expect(probe.snapshot).toMatchObject({ schemaVersion: 4, purpose: 'runtime_validation', executionPlan: null });
    expect((await db.task.findUniqueOrThrow({ where: { id: probe.task.id } })).purpose).toBe('runtime_validation');
  });

  it('captures exact credential/check authority with task and keeps it after a settings write', async () => {
    const id = await owner(true);
    const launched = await authorizeRuntimeLaunch(db, fm, input(id), config);
    expect(launched.credential.apiKey).toBe('first-key');
    expect(launched.snapshot).toMatchObject({ schemaVersion: 4, purpose: 'user',
      executionPlan: { schemaVersion: 1 }, contextLength: 196608 });
    await fm.put(id, 'second-key', 'MiniMaxAI/MiniMax-M2.5');
    expect(launched.credential.apiKey).toBe('first-key');
    await expect(authorizeRuntimeLaunch(db, fm, input(id), config)).rejects.toBeInstanceOf(RuntimeUnavailable);
  });

  it('releases the owner transaction before sandbox network creation', async () => {
    const id = await owner(true);
    const launched = await authorizeRuntimeLaunch(db, fm, input(id), config);
    let signalCreate!: () => void;
    const createStarted = new Promise<void>((resolve) => { signalCreate = resolve; });
    let releaseCreate!: (sandbox: E2BSandbox) => void;
    const waitingCreate = new Promise<E2BSandbox>((resolve) => { releaseCreate = resolve; });
    const factory = { create: vi.fn(async () => { signalCreate(); return waitingCreate; }) };
    const manager = new SandboxManager({ templateId: asset.selector, taskTimeoutMs: 120_000 }, factory,
      { info: vi.fn(), error: vi.fn() } as unknown as Logger,
      { pre: vi.fn(async () => {}), guest: vi.fn(async () => {}) });
    const run = (async () => { for await (const _ of manager.createAndExecute({ taskId: launched.task.id,
      text: 'test', files: [], template: null, executionSnapshot: launched.snapshot }, launched.credential)) { /* drain */ } })();
    await createStarted;
    try {
      await fm.put(id, 'new-key-while-create-waits', 'MiniMaxAI/MiniMax-M2.5');
      expect(launched.credential.apiKey).toBe('first-key');
    } finally {
      releaseCreate({ sandboxId: 'fixture-id', files: { write: async () => {}, read: async () => '' },
        commands: { run: async () => ({ stdout: '', stderr: '', exitCode: 1 }) }, kill: async () => {} });
      await run.catch(() => {});
    }
  });
});
