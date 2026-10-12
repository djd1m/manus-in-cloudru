import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@manusru/db';
import { HarnessLibrary, HarnessConflict } from '../services/harness-library.js';
import { createSelectedTask } from '../services/harness-selection.js';
import { CreateTaskBodySchema } from '../schemas.js';
import { testProbeSnapshot, testRuntimeAsset, testRuntimeConfig } from './personal-runtime-fixture.js';

const db = new PrismaClient();
const library = new HarnessLibrary(db, testRuntimeAsset.selector, true, testRuntimeConfig);
const users: string[] = [];
async function user() {
  const created = await db.user.create({ data: { email: `${randomUUID()}@example.test`, name: 'S1 test' } });
  users.push(created.id);
  return created.id;
}
const submit = (userId: string, selection: { runtimeId?: 'claude'; harnessRevisionId?: string; preferenceVersion?: number } = {}) =>
  createSelectedTask(db, { userId, text: 'Тестовая задача', template: null, executionMode: 'demo', selection,
    templateReference: 'test-alias', modelId: 'MiniMaxAI/MiniMax-M2.5' });

describe.skipIf(process.env.RUN_DB_TESTS !== '1')('S1 selection with real PostgreSQL', () => {
  beforeAll(async () => { await db.$connect(); });
  afterAll(async () => {
    await db.task.deleteMany({ where: { userId: { in: users } } });
    await db.user.deleteMany({ where: { id: { in: users } } });
    await db.$disconnect();
  });

  it('initializes a persisted owned base once under concurrent settings reads and submissions', async () => {
    const id = await user();
    const results = await Promise.all([library.list(id), library.list(id), submit(id)]);
    expect(results[0].preference.harnessId).toBe(results[1].preference.harnessId);
    expect(results[2].snapshot.harnessId).toBe(results[0].preference.harnessId);
    expect(await db.harness.count({ where: { userId: id } })).toBe(1);
    expect(results[2].snapshot.instructions).toBe('');
  });

  it('rejects null/half pair, foreign and stale revisions, and wrong preference version', async () => {
    const a = await user(); const b = await user();
    const created = await library.create(a, 'Свой', 'Первая инструкция');
    const foreign = await db.harness.findUniqueOrThrow({ where: { id: created.id } });
    expect(CreateTaskBodySchema.safeParse({ text: 'x', runtimeId: 'claude' }).success).toBe(false);
    expect(CreateTaskBodySchema.safeParse({ text: 'x', runtimeId: null, harnessRevisionId: null }).success).toBe(false);
    await expect(submit(b, { runtimeId: 'claude', harnessRevisionId: foreign.currentRevisionId! })).rejects.toBeInstanceOf(HarnessConflict);
    const prefs = await library.list(a);
    await expect(submit(a, { preferenceVersion: prefs.preference.version + 1 })).rejects.toBeInstanceOf(HarnessConflict);
    await library.edit(a, created.id, created.currentRevisionId!, 'Свой', 'Свой', 'Вторая инструкция');
    await expect(submit(a, { runtimeId: 'claude', harnessRevisionId: created.currentRevisionId! })).rejects.toBeInstanceOf(HarnessConflict);
  });

  it('pins instruction text, follows default current revision and leaves FM model unchanged', async () => {
    const id = await user();
    await db.fmSettings.create({ data: { userId: id, ciphertext: Buffer.from('test'), nonce: Buffer.from('test'), tag: Buffer.from('test'), model: 'MiniMaxAI/MiniMax-M2.5' } });
    const created = await library.create(id, 'Рабочий', 'Первый текст');
    const prefs = await library.list(id);
    const fm = await db.fmSettings.findUniqueOrThrow({ where: { userId: id } });
    const checkId = randomUUID();
    const checkTask = await db.task.create({ data: { userId: id, purpose: 'runtime_validation', inputText: 'test probe',
      status: 'completed', cleanupState: 'confirmed', executionSnapshot: testProbeSnapshot(checkId, 1,
        fm.configurationGeneration, fm.model) } });
    await db.personalRuntimeValidation.create({ data: { id: checkId, userId: id, runtimeId: 'claude', taskId: checkTask.id,
      settingsVersion: 1, configurationGeneration: fm.configurationGeneration, modelId: fm.model,
      status: 'succeeded', checkedAt: new Date() } });
    await db.userRuntimeSetting.create({ data: { userId: id, runtimeId: 'claude', enabled: true,
      settingsVersion: 1, latestCheckId: checkId, defaultHarnessId: prefs.preference.harnessId } });
    await library.setDefault(id, created.id, prefs.preference.version);
    const first = await submit(id);
    const edited = await library.edit(id, created.id, created.currentRevisionId!, 'Рабочий', 'Рабочий', 'Новый текст');
    const second = await submit(id);
    expect(first.snapshot.instructions).toBe('Первый текст');
    expect(second.snapshot.instructions).toBe('Новый текст');
    expect(first.snapshot.harnessRevisionId).not.toBe(second.snapshot.harnessRevisionId);
    expect(first.snapshot.preparationFingerprint).toBe(second.snapshot.preparationFingerprint);
    expect((await db.task.findUniqueOrThrow({ where: { id: first.task.id } })).executionSnapshot).toMatchObject({ instructions: 'Первый текст' });
    const base = (await library.list(id)).harnesses.find((h) => h.id !== created.id)!;
    const override = await submit(id, { runtimeId: 'claude', harnessRevisionId: base.currentRevision.id });
    expect(override.snapshot.harnessId).toBe(base.id);
    expect((await library.list(id)).preference.harnessId).toBe(created.id);
    expect((await db.fmSettings.findUniqueOrThrow({ where: { userId: id } })).model).toBe('MiniMaxAI/MiniMax-M2.5');
    await expect(library.remove(id, created.id, edited.currentRevisionId!, edited.name)).rejects.toBeInstanceOf(HarnessConflict);
  });
  it('does not infer a verified image digest from a sha256-looking template selector', async () => {
    const id = await user();
    const reference = `private-template@sha256:${'a'.repeat(64)}`;
    const result = await createSelectedTask(db, { userId: id, text: 'Тест', template: null, executionMode: 'demo',
      selection: {}, templateReference: reference, modelId: 'MiniMaxAI/MiniMax-M2.5' });
    expect(result.snapshot.templateReference).toBe(reference);
    expect(result.snapshot.templateIdentityKind).toBe('alias');
    expect(result.snapshot.imageDigest).toBeNull();
    expect(result.snapshot.runtimeVersion).toBeNull();
  });
});
