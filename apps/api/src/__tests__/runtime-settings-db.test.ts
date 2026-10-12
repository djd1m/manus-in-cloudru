import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@manusru/db';
import { HarnessConflict, HarnessLibrary } from '../services/harness-library.js';
import { FmSettingsService } from '../services/fm-settings.js';
import { ownerRuntimeSetting, requirePersonalReady } from '../services/runtime-admission.js';
import { testProbeSnapshot, testRuntimeAsset, testRuntimeConfig } from './personal-runtime-fixture.js';

const db = new PrismaClient();
const library = new HarnessLibrary(db, testRuntimeAsset.selector, true, testRuntimeConfig);
const fm = new FmSettingsService(db, '44'.repeat(32));
const users: string[] = [];

describe.skipIf(process.env.RUN_DB_TESTS !== '1')('Claude runtime default settings with PostgreSQL', () => {
  beforeAll(async () => { await db.$connect(); });
  afterAll(async () => {
    await db.task.deleteMany({ where: { userId: { in: users } } });
    await db.user.deleteMany({ where: { id: { in: users } } });
    await db.$disconnect();
  });

  it('serializes competing CAS defaults and preserves the exact personal PASS', async () => {
    const user = await db.user.create({ data: { email: `${randomUUID()}@test.example`, name: 'Default CAS' } });
    users.push(user.id);
    const initial = await library.list(user.id);
    await fm.put(user.id, 'test-key', 'MiniMaxAI/MiniMax-M2.5');
    const setting = await db.$transaction((tx) => ownerRuntimeSetting(tx, user.id));
    const credential = await db.fmSettings.findUniqueOrThrow({ where: { userId: user.id } });
    const checkId = randomUUID();
    const task = await db.task.create({ data: { userId: user.id, purpose: 'runtime_validation',
      inputText: 'test-only successful check', status: 'completed', cleanupState: 'confirmed',
      executionSnapshot: testProbeSnapshot(checkId, setting.settingsVersion, credential.configurationGeneration, credential.model) } });
    const check = await db.personalRuntimeValidation.create({ data: { id: checkId, userId: user.id, runtimeId: 'claude',
      taskId: task.id, settingsVersion: setting.settingsVersion, configurationGeneration: credential.configurationGeneration,
      modelId: credential.model, status: 'succeeded', checkedAt: new Date() } });
    await db.userRuntimeSetting.update({ where: { userId_runtimeId: { userId: user.id, runtimeId: 'claude' } },
      data: { latestCheckId: check.id } });
    const first = await library.create(user.id, 'Первый', 'Первый');
    const second = await library.create(user.id, 'Второй', 'Второй');
    const results = await Promise.allSettled([
      library.setDefault(user.id, first.id, initial.preference.version),
      library.setDefault(user.id, second.id, initial.preference.version),
    ]);
    expect(results.filter((item) => item.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter((item) => item.status === 'rejected')).toHaveLength(1);
    expect(results.find((item) => item.status === 'rejected')).toMatchObject({ reason: expect.any(HarnessConflict) });
    const preference = await db.runtimePreference.findUniqueOrThrow({ where: { userId: user.id } });
    const projected = await db.userRuntimeSetting.findUniqueOrThrow({ where: { userId_runtimeId: { userId: user.id, runtimeId: 'claude' } } });
    expect(preference.version).toBe(initial.preference.version + 1);
    expect(projected.defaultHarnessId).toBe(preference.harnessId);
    expect(projected.settingsVersion).toBe(setting.settingsVersion);
    expect(projected.latestCheckId).toBe(check.id);
    expect((await db.$transaction((tx) => requirePersonalReady(tx, user.id, testRuntimeAsset.selector, testRuntimeConfig))).check.id).toBe(check.id);
  });
});
