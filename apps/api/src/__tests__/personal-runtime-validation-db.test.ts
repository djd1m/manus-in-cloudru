import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@manusru/db';
import { FmSettingsService } from '../services/fm-settings.js';
import { invalidateCurrentCredentialCheck, ownerRuntimeSetting, requirePersonalReady, settlePersonalCheck,
  startPersonalCheck, RuntimeUnavailable } from '../services/runtime-admission.js';
import { testProbeSnapshot, testRuntimeAsset, testRuntimeConfig } from './personal-runtime-fixture.js';

const db = new PrismaClient();
const users: string[] = [];
const fm = new FmSettingsService(db, '44'.repeat(32));
async function owner() {
  const user = await db.user.create({ data: { email: `${randomUUID()}@test.example`, name: 'Personal test' } });
  users.push(user.id);
  await db.$transaction((tx) => ownerRuntimeSetting(tx, user.id));
  await fm.put(user.id, 'private-test-key', 'MiniMaxAI/MiniMax-M2.5');
  return user.id;
}
async function success(userId: string) {
  const setting = await db.userRuntimeSetting.findUniqueOrThrow({ where: { userId_runtimeId: { userId, runtimeId: 'claude' } } });
  const credential = await db.fmSettings.findUniqueOrThrow({ where: { userId } });
  const checkId = randomUUID();
  const task = await db.task.create({ data: { userId, purpose: 'runtime_validation', inputText: 'internal test probe',
    status: 'completed', cleanupState: 'confirmed', executionSnapshot: testProbeSnapshot(checkId, setting.settingsVersion,
      credential.configurationGeneration, credential.model) } });
  const check = await db.personalRuntimeValidation.create({ data: { id: checkId, userId, runtimeId: 'claude', taskId: task.id,
    settingsVersion: setting.settingsVersion, configurationGeneration: credential.configurationGeneration,
    modelId: credential.model, status: 'succeeded', checkedAt: new Date() } });
  await db.userRuntimeSetting.update({ where: { userId_runtimeId: { userId, runtimeId: 'claude' } },
    data: { latestCheckId: check.id } });
  return check;
}

describe.skipIf(process.env.RUN_DB_TESTS !== '1')('personal Claude validation identity with PostgreSQL', () => {
  beforeAll(async () => { await db.$connect(); });
  afterAll(async () => { await db.task.deleteMany({ where: { userId: { in: users } } });
    await db.user.deleteMany({ where: { id: { in: users } } }); await db.$disconnect(); });

  it('does not seed readiness and rotates generation for every explicit key replacement', async () => {
    const id = await owner();
    await expect(db.$transaction((tx) => requirePersonalReady(tx, id, testRuntimeAsset.selector, testRuntimeConfig))).rejects.toBeInstanceOf(RuntimeUnavailable);
    const first = await db.fmSettings.findUniqueOrThrow({ where: { userId: id } });
    await fm.put(id, 'private-test-key', first.model);
    const replacement = await db.fmSettings.findUniqueOrThrow({ where: { userId: id } });
    expect(replacement.configurationGeneration).not.toBe(first.configurationGeneration);
    await fm.put(id, undefined, first.model);
    expect((await db.fmSettings.findUniqueOrThrow({ where: { userId: id } })).configurationGeneration).toBe(replacement.configurationGeneration);
    await fm.put(id, undefined, 'another/model');
    expect((await db.fmSettings.findUniqueOrThrow({ where: { userId: id } })).configurationGeneration).not.toBe(first.configurationGeneration);
    await fm.delete(id);
    await fm.put(id, 'private-test-key', first.model);
    expect((await db.fmSettings.findUniqueOrThrow({ where: { userId: id } })).configurationGeneration).not.toBe(first.configurationGeneration);
  });

  it('keeps the newer success when an older same-generation callback settles', async () => {
    const id = await owner();
    const old = await success(id);
    const latest = await success(id);
    await settlePersonalCheck(db, id, latest.id);
    expect((await db.personalRuntimeValidation.findUniqueOrThrow({ where: { id: latest.id } })).checkedAt)
      .toEqual(latest.checkedAt);
    await db.personalRuntimeValidation.update({ where: { id: old.id }, data: { status: 'pending' } });
    await settlePersonalCheck(db, id, old.id);
    expect((await db.personalRuntimeValidation.findUniqueOrThrow({ where: { id: latest.id } })).status).toBe('succeeded');
    expect((await db.$transaction((tx) => requirePersonalReady(tx, id, testRuntimeAsset.selector, testRuntimeConfig))).check.id).toBe(latest.id);
    await invalidateCurrentCredentialCheck(db, id, { checkId: old.id, settingsVersion: old.settingsVersion,
      configurationGeneration: old.configurationGeneration });
    expect((await db.personalRuntimeValidation.findUniqueOrThrow({ where: { id: latest.id } })).status).toBe('succeeded');
    await invalidateCurrentCredentialCheck(db, id, { checkId: latest.id, settingsVersion: latest.settingsVersion,
      configurationGeneration: latest.configurationGeneration });
    expect((await db.personalRuntimeValidation.findUniqueOrThrow({ where: { id: latest.id } })).status).toBe('failed');
    await settlePersonalCheck(db, id, latest.id); // GET /runtime-settings settles the current check.
    expect(await db.personalRuntimeValidation.findUniqueOrThrow({ where: { id: latest.id } })).toMatchObject({
      status: 'failed', reason: 'Провайдер явно отклонил текущий ключ', checkedAt: latest.checkedAt,
    });
    await expect(db.$transaction((tx) => requirePersonalReady(tx, id, testRuntimeAsset.selector, testRuntimeConfig))).rejects.toBeInstanceOf(RuntimeUnavailable);
    await fm.put(id, undefined, 'other/model');
    await expect(db.$transaction((tx) => requirePersonalReady(tx, id, testRuntimeAsset.selector, testRuntimeConfig))).rejects.toBeInstanceOf(RuntimeUnavailable);
  });

  it('settles superseded and disabled probes historically without reviving readiness', async () => {
    const id = await owner();
    const first = await startPersonalCheck(db, fm, id, 1, testRuntimeAsset.selector, testRuntimeConfig);
    await db.task.update({ where: { id: first.task.id }, data: { status: 'completed', cleanupState: 'confirmed' } });
    const second = await startPersonalCheck(db, fm, id, 1, testRuntimeAsset.selector, testRuntimeConfig);
    await settlePersonalCheck(db, id, first.checkId);
    expect(await db.personalRuntimeValidation.findUniqueOrThrow({ where: { id: first.checkId } }))
      .toMatchObject({ status: 'succeeded' });
    expect((await db.userRuntimeSetting.findUniqueOrThrow({ where: { userId_runtimeId: { userId: id, runtimeId: 'claude' } } })).latestCheckId)
      .toBe(second.checkId);
    await db.userRuntimeSetting.update({ where: { userId_runtimeId: { userId: id, runtimeId: 'claude' } },
      data: { enabled: false, settingsVersion: { increment: 1 }, latestCheckId: null } });
    await db.task.update({ where: { id: second.task.id }, data: { status: 'completed', cleanupState: 'confirmed' } });
    await settlePersonalCheck(db, id, second.checkId);
    expect(await db.personalRuntimeValidation.findUniqueOrThrow({ where: { id: second.checkId } }))
      .toMatchObject({ status: 'succeeded' });
    await expect(db.$transaction((tx) => requirePersonalReady(tx, id, testRuntimeAsset.selector, testRuntimeConfig)))
      .rejects.toBeInstanceOf(RuntimeUnavailable);
  });

  it('allows a fresh check after exact credential invalidation', async () => {
    const id = await owner();
    const old = await success(id);
    await invalidateCurrentCredentialCheck(db, id, { checkId: old.id, settingsVersion: old.settingsVersion,
      configurationGeneration: old.configurationGeneration });
    await settlePersonalCheck(db, id, old.id);
    await expect(db.$transaction((tx) => requirePersonalReady(tx, id, testRuntimeAsset.selector, testRuntimeConfig)))
      .rejects.toBeInstanceOf(RuntimeUnavailable);
    const fresh = await startPersonalCheck(db, fm, id, old.settingsVersion, testRuntimeAsset.selector, testRuntimeConfig);
    await db.task.update({ where: { id: fresh.task.id }, data: { status: 'completed', cleanupState: 'confirmed' } });
    await settlePersonalCheck(db, id, fresh.checkId);
    expect((await db.$transaction((tx) => requirePersonalReady(tx, id, testRuntimeAsset.selector, testRuntimeConfig))).check.id)
      .toBe(fresh.checkId);
    expect((await db.personalRuntimeValidation.findUniqueOrThrow({ where: { id: old.id } })).status).toBe('failed');
  });
});
