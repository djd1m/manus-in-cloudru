import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@manusru/db';
import { MODEL_METADATA_VERSION, type ExecutionSnapshot } from '@manusru/shared';
import { HarnessLibrary, HarnessConflict } from '../services/harness-library.js';
import { TaskRepository } from '../services/task-repository.js';
import { preparationFingerprint } from '../services/harness-preparation-state.js';
import { FmSettingsService } from '../services/fm-settings.js';
import { authorizeRuntimeLaunch, ownerRuntimeSetting, requirePersonalReady } from '../services/runtime-admission.js';
import { registryVersion } from '../services/harness-selection.js';
import { testProbeSnapshot, testRuntimeAsset, testRuntimeConfig } from './personal-runtime-fixture.js';

const db = new PrismaClient();
const fm = new FmSettingsService(db, '44'.repeat(32));
const codexAsset = { ...testRuntimeAsset, expectedTemplateId: 'codex-template',
  selector: 'codex-template:build-00000000-0000-4000-8000-000000000000', cliVersion: '0.162.1' };
const codexConfig = { asset: codexAsset, maxMs: 120000, reason: null };
const configs = { hermes: { asset: null, maxMs: 120000, reason: 'Hermes asset не настроен' }, claude: testRuntimeConfig, codex: codexConfig, opencode: { asset: null, maxMs: 120000, reason: 'OpenCode asset не настроен' } };
const library = new HarnessLibrary(db, testRuntimeAsset.selector, true, testRuntimeConfig, configs);
const users: string[] = [];

async function pass(userId: string, runtimeId: 'claude' | 'codex') {
  const setting = await db.$transaction((tx) => ownerRuntimeSetting(tx, userId, runtimeId));
  const credential = await db.fmSettings.findUniqueOrThrow({ where: { userId } });
  const checkId = randomUUID();
  const snapshot: ExecutionSnapshot = runtimeId === 'claude'
    ? testProbeSnapshot(checkId, setting.settingsVersion, credential.configurationGeneration, credential.model)
    : { schemaVersion: 5, runtimeId, purpose: 'runtime_validation', templateReference: codexAsset.selector,
      registryVersion: registryVersion(codexAsset.selector), modelId: credential.model, contextLength: 196608,
      modelMetadataVersion: MODEL_METADATA_VERSION, adapterVersion: 's4b-codex-shell-v2', parserVersion: 's4b-codex-json',
      asset: codexAsset, material: null, nonce: 'a'.repeat(48), authorization: {
        checkId, settingsVersion: setting.settingsVersion, configurationGeneration: credential.configurationGeneration } };
  const task = await db.task.create({ data: { userId, purpose: 'runtime_validation', inputText: 'synthetic fixture',
    status: 'completed', cleanupState: 'confirmed', executionSnapshot: snapshot } });
  const check = await db.personalRuntimeValidation.create({ data: { id: checkId, userId, runtimeId, taskId: task.id,
    settingsVersion: setting.settingsVersion, configurationGeneration: credential.configurationGeneration,
    modelId: credential.model, status: 'succeeded', checkedAt: new Date() } });
  await db.userRuntimeSetting.update({ where: { userId_runtimeId: { userId, runtimeId } }, data: { latestCheckId: checkId } });
  return check;
}

describe.skipIf(process.env.RUN_DB_TESTS !== '1')('Codex owner authority with PostgreSQL', () => {
  beforeAll(async () => { await db.$connect(); });
  afterAll(async () => {
    await db.task.deleteMany({ where: { userId: { in: users } } });
    await db.user.deleteMany({ where: { id: { in: users } } });
    await db.$disconnect();
  });
  it('keeps old Codex history readable while revoking its prior personal readiness', async () => {
    const user = await db.user.create({ data: { email: `${randomUUID()}@test.example`, name: 'Old Codex history' } });
    users.push(user.id);
    await fm.put(user.id, 'synthetic-key', 'MiniMaxAI/MiniMax-M2.5');
    await db.$transaction((tx) => ownerRuntimeSetting(tx, user.id, 'codex'));
    await db.userRuntimeSetting.update({ where: { userId_runtimeId: { userId: user.id, runtimeId: 'codex' } },
      data: { enabled: true, settingsVersion: { increment: 1 } } });
    const check = await pass(user.id, 'codex');
    const current = (await db.task.findUniqueOrThrow({ where: { id: check.taskId } })).executionSnapshot as Extract<ExecutionSnapshot, { schemaVersion: 5 }>;
    const oldProbe = { ...current, adapterVersion: 's4b-codex' as const };
    await db.task.update({ where: { id: check.taskId }, data: { executionSnapshot: oldProbe } });
    await expect(db.$transaction((tx) => requirePersonalReady(tx, user.id, codexAsset.selector, codexConfig, 'codex'))).rejects.toThrow();

    const { nonce: _nonce, ...base } = oldProbe;
    const oldUserSnapshot: ExecutionSnapshot = { ...base, purpose: 'user', material: {
      harnessId: randomUUID(), harnessName: 'Historical', harnessRevisionId: randomUUID(),
      instructionDigest: 'historical', instructions: 'historical', sourceBinding: null, recipe: null,
      preparationFingerprint: null, preparationValidationId: null, preparationMaxMs: null,
    } };
    const task = await db.task.create({ data: { userId: user.id, purpose: 'user', inputText: 'old native task',
      status: 'completed', cleanupState: 'confirmed', executionSnapshot: oldUserSnapshot } });
    const repository = new TaskRepository(db);
    expect((await repository.getById(task.id))?.executionSnapshot).toMatchObject(oldUserSnapshot);
    expect((await repository.listByUser(user.id)).find((item) => item.id === task.id)?.executionSnapshot).toMatchObject(oldUserSnapshot);
  });
  it('Codex defaults preserve Claude check and default', async () => {
    const user = await db.user.create({ data: { email: `${randomUUID()}@test.example`, name: 'Codex default' } });
    users.push(user.id);
    const base = await library.list(user.id);
    await fm.put(user.id, 'synthetic-key', 'MiniMaxAI/MiniMax-M2.5');
    const claudeCheck = await pass(user.id, 'claude');
    const codexInitial = await db.$transaction((tx) => ownerRuntimeSetting(tx, user.id, 'codex'));
    expect(codexInitial.enabled).toBe(false);
    expect(codexInitial.defaultHarnessId).toBeNull();
    await expect(db.$transaction((tx) => requirePersonalReady(tx, user.id, codexAsset.selector, codexConfig, 'codex'))).rejects.toThrow();
    await db.userRuntimeSetting.update({ where: { userId_runtimeId: { userId: user.id, runtimeId: 'codex' } }, data: { enabled: true, settingsVersion: { increment: 1 } } });
    await expect(authorizeRuntimeLaunch(db, fm, { userId: user.id, text: 'Claude PASS cannot authorize Codex', template: null,
      executionMode: 'live', selection: { runtimeId: 'codex', harnessRevisionId: base.harnesses[0]!.currentRevision.id },
      templateReference: codexAsset.selector, modelId: '' }, configs)).rejects.toThrow();
    const codexCheck = await pass(user.id, 'codex');
    const chosen = await library.create(user.id, 'Codex selected', 'S4B_CODEX_ONLY');
    const updated = await library.setDefault(user.id, chosen.id, base.preference.version, 'codex', false);
    expect(updated.runtimeId).toBe('claude');
    expect(updated.harnessId).toBe(base.preference.harnessId);
    const claude = await db.userRuntimeSetting.findUniqueOrThrow({ where: { userId_runtimeId: { userId: user.id, runtimeId: 'claude' } } });
    const codex = await db.userRuntimeSetting.findUniqueOrThrow({ where: { userId_runtimeId: { userId: user.id, runtimeId: 'codex' } } });
    expect(claude.defaultHarnessId).toBe(base.preference.harnessId);
    expect(claude.latestCheckId).toBe(claudeCheck.id);
    expect(codex.defaultHarnessId).toBe(chosen.id);
    expect(codex.latestCheckId).toBe(codexCheck.id);
    expect(codex.settingsVersion).toBe(2);
    const switched = await library.setDefault(user.id, null, updated.version, 'codex', true);
    expect(switched.harnessId).toBe(chosen.id);
    expect(switched.runtimeId).toBe('codex');
    const attempts = await Promise.allSettled([
      library.setDefault(user.id, chosen.id, switched.version, 'codex', true),
      library.setDefault(user.id, base.preference.harnessId, switched.version, 'claude', true),
    ]);
    expect(attempts.filter((attempt) => attempt.status === 'fulfilled')).toHaveLength(1);
    expect(attempts.find((attempt) => attempt.status === 'rejected')).toMatchObject({ reason: expect.any(HarnessConflict) });
    const before = await db.runtimePreference.findUniqueOrThrow({ where: { userId: user.id } });
    const task = await authorizeRuntimeLaunch(db, fm, { userId: user.id, text: 'Use selected Codex', template: null,
      executionMode: 'live', selection: { runtimeId: 'codex', harnessRevisionId: chosen.currentRevisionId! },
      templateReference: codexAsset.selector, modelId: '' }, configs);
    expect(task.snapshot.schemaVersion).toBe(5);
    expect(task.snapshot.runtimeId).toBe('codex');
    expect((await db.runtimePreference.findUniqueOrThrow({ where: { userId: user.id } })).version).toBe(before.version);
    const foreign = await db.user.create({ data: { email: `${randomUUID()}@test.example`, name: 'Foreign source' } });
    users.push(foreign.id);
    const source = await db.harnessSource.create({ data: { userId: foreign.id, sourceKind: 'upload', sourceRef: 'foreign',
      transportDigest: 'a'.repeat(64), contentDigest: 'b'.repeat(64), manifest: { eligibility: 'passive', format: 'skill' }, bundle: Buffer.from('foreign') } });
    if (task.snapshot.schemaVersion !== 5 || !task.snapshot.material) throw new Error('Expected Codex material');
    await expect(new TaskRepository(db).loadSelectedSource(task.task.id, { ...task.snapshot, material: { ...task.snapshot.material,
      sourceBinding: { sourceId: source.id, contentDigest: source.contentDigest, sourceKind: 'upload', sourceEligibility: 'passive',
        resolvedCommit: null, selectedSourceEntries: ['SKILL.md'], format: 'skill' } } })).rejects.toThrow('Selected source unavailable');
    const current = await db.userRuntimeSetting.findUniqueOrThrow({ where: { userId_runtimeId: { userId: user.id, runtimeId: 'codex' } } });
    const credential = await db.fmSettings.findUniqueOrThrow({ where: { userId: user.id } });
    const failedTask = await db.task.create({ data: { userId: user.id, purpose: 'runtime_validation', inputText: 'failed latest',
      status: 'failed', cleanupState: 'confirmed' } });
    const failedCheck = await db.personalRuntimeValidation.create({ data: { userId: user.id, runtimeId: 'codex', taskId: failedTask.id,
      settingsVersion: current.settingsVersion, configurationGeneration: credential.configurationGeneration, modelId: credential.model,
      status: 'failed', reason: 'synthetic failure' } });
    await db.userRuntimeSetting.update({ where: { userId_runtimeId: { userId: user.id, runtimeId: 'codex' } }, data: { latestCheckId: failedCheck.id } });
    await expect(db.$transaction((tx) => requirePersonalReady(tx, user.id, codexAsset.selector, codexConfig, 'codex'))).rejects.toThrow();
  });
  it('initializes Claude default before a Codex-first settings read and keeps it after global switch', async () => {
    const user = await db.user.create({ data: { email: `${randomUUID()}@test.example`, name: 'Codex first' } });
    users.push(user.id);
    const base = await library.list(user.id);
    await fm.put(user.id, 'synthetic-key', 'MiniMaxAI/MiniMax-M2.5');
    const codex = await db.$transaction((tx) => ownerRuntimeSetting(tx, user.id, 'codex'));
    expect(codex.defaultHarnessId).toBeNull();
    const claude = await db.userRuntimeSetting.findUniqueOrThrow({ where: { userId_runtimeId: { userId: user.id, runtimeId: 'claude' } } });
    expect(claude.defaultHarnessId).toBe(base.preference.harnessId);
    await db.userRuntimeSetting.update({ where: { userId_runtimeId: { userId: user.id, runtimeId: 'codex' } }, data: { enabled: true, settingsVersion: { increment: 1 } } });
    await pass(user.id, 'codex');
    const selected = await library.create(user.id, 'Codex first selected', 'selected');
    const perRuntime = await library.setDefault(user.id, selected.id, base.preference.version, 'codex', false);
    await library.setDefault(user.id, null, perRuntime.version, 'codex', true);
    expect((await db.$transaction((tx) => ownerRuntimeSetting(tx, user.id, 'claude'))).defaultHarnessId).toBe(base.preference.harnessId);
  });
  it('projects unresolved older recipe checks by harness and runtime after a revision edit', async () => {
    const user = await db.user.create({ data: { email: `${randomUUID()}@test.example`, name: 'Codex projection' } });
    users.push(user.id);
    const created = await library.create(user.id, 'Recipe history', 'old');
    const recipe = await library.saveRecipe(user.id, created.id, created.currentRevisionId!, 'Recipe history',
      { schemaVersion: 1, steps: ['echo old'], cwd: '/workspace', timeoutMs: 300000 });
    const codexJob = await db.harnessValidation.create({ data: { userId: user.id, harnessRevisionId: recipe.id,
      kind: 'preparation', fingerprint: 'old-codex', expectedConfig: { runtimeId: 'codex' }, status: 'running',
      cleanupState: 'pending', deadlineAt: new Date(Date.now() + 60000) } });
    const claudeJob = await db.harnessValidation.create({ data: { userId: user.id, harnessRevisionId: recipe.id,
      kind: 'preparation', fingerprint: 'old-claude', expectedConfig: { runtimeId: 'claude' }, status: 'running',
      cleanupState: 'pending', deadlineAt: new Date(Date.now() + 60000) } });
    const changed = await library.saveRecipe(user.id, created.id, recipe.id, 'Recipe history',
      { schemaVersion: 1, steps: ['echo new'], cwd: '/workspace', timeoutMs: 300000 });
    const source = await db.harnessSource.create({ data: { userId: user.id, sourceKind: 'upload', sourceRef: 'new source',
      transportDigest: 'c'.repeat(64), contentDigest: 'd'.repeat(64), manifest: { format: 'markdown', eligibility: 'passive' },
      bundle: Buffer.from('new source') } });
    await db.harnessRevision.update({ where: { id: changed.id }, data: { sourceId: source.id } });
    const first = (await library.list(user.id)).harnesses.find((item) => item.id === created.id)!;
    expect(first.currentRevision.id).toBe(changed.id);
    expect(first.codexPreparation?.validation?.id).toBe(codexJob.id);
    expect(first.preparation?.validation?.id).toBe(claudeJob.id);
    await db.harnessValidation.update({ where: { id: codexJob.id }, data: { status: 'failed', cleanupState: 'failed' } });
    await db.harnessValidation.update({ where: { id: claudeJob.id }, data: { status: 'cancelled', cleanupState: 'unknown' } });
    expect((await library.list(user.id)).harnesses.find((item) => item.id === created.id)?.codexPreparation?.validation?.id).toBe(codexJob.id);
    expect((await library.list(user.id)).harnesses.find((item) => item.id === created.id)?.preparation?.validation?.id).toBe(claudeJob.id);
  });
  it('does not grant a Codex recipe from Claude PASS and refuses unsafe default recipe removal', async () => {
    const user = await db.user.create({ data: { email: `${randomUUID()}@test.example`, name: 'Recipe boundaries' } });
    users.push(user.id);
    const base = await library.list(user.id);
    await fm.put(user.id, 'synthetic-key', 'MiniMaxAI/MiniMax-M2.5');
    await db.$transaction((tx) => ownerRuntimeSetting(tx, user.id, 'codex'));
    await db.userRuntimeSetting.update({ where: { userId_runtimeId: { userId: user.id, runtimeId: 'codex' } }, data: { enabled: true, settingsVersion: { increment: 1 } } });
    await pass(user.id, 'codex');
    const recipe = { schemaVersion: 1 as const, steps: ['echo ready'], cwd: '/workspace', timeoutMs: 300000 };
    const prepare = async (name: string, eligibility: 'passive' | 'preparation_required') => {
      const harness = await library.create(user.id, name, name);
      const source = await db.harnessSource.create({ data: { userId: user.id, sourceKind: 'upload', sourceRef: name,
        transportDigest: 'a'.repeat(64), contentDigest: randomUUID().replaceAll('-', '').padEnd(64, '0'),
        manifest: { format: 'skill', eligibility }, bundle: Buffer.from('source') } });
      await db.harnessRevision.update({ where: { id: harness.currentRevisionId! }, data: { sourceId: source.id } });
      const revision = await library.saveRecipe(user.id, harness.id, harness.currentRevisionId!, name, recipe);
      return { harness, source, revision };
    };
    const restricted = await prepare('Needs preparation', 'preparation_required');
    const fingerprint = (runtimeId: 'claude' | 'codex', item: typeof restricted) => preparationFingerprint({
      harnessId: item.harness.id, recipe, sourceDigest: item.source.contentDigest, entries: [],
      asset: runtimeId === 'codex' ? codexAsset : testRuntimeAsset, modelId: 'MiniMaxAI/MiniMax-M2.5', runtimeId,
    });
    const recordPass = async (runtimeId: 'claude' | 'codex', item: typeof restricted) => db.harnessValidation.create({ data: {
      userId: user.id, harnessRevisionId: item.revision.id, kind: 'preparation', fingerprint: fingerprint(runtimeId, item),
      expectedConfig: { runtimeId }, status: 'succeeded', cleanupState: 'confirmed', deadlineAt: new Date(Date.now() + 60000),
    } });
    await recordPass('claude', restricted);
    await expect(library.setDefault(user.id, restricted.harness.id, base.preference.version, 'codex', false)).rejects.toBeInstanceOf(HarnessConflict);
    await recordPass('codex', restricted);
    const codexDefault = await library.setDefault(user.id, restricted.harness.id, base.preference.version, 'codex', false);
    await db.harnessValidation.create({ data: { userId: user.id, harnessRevisionId: restricted.revision.id,
      kind: 'preparation', fingerprint: fingerprint('codex', restricted), expectedConfig: { runtimeId: 'codex' },
      status: 'failed', cleanupState: 'confirmed', deadlineAt: new Date(Date.now() + 60000),
      createdAt: new Date(Date.now() + 1000) } });
    const revoked = (await library.list(user.id)).harnesses.find((item) => item.id === restricted.harness.id)!;
    expect(revoked.codexPreparation?.eligible).toBe(false);
    expect(revoked.preparation?.eligible).toBe(true);
    await expect(library.setDefault(user.id, restricted.harness.id, codexDefault.version, 'codex', false)).rejects.toBeInstanceOf(HarnessConflict);
    await expect(authorizeRuntimeLaunch(db, fm, { userId: user.id, text: 'revoked recipe', template: null,
      executionMode: 'live', selection: { runtimeId: 'codex', harnessRevisionId: restricted.revision.id },
      templateReference: codexAsset.selector, modelId: '' }, configs)).rejects.toBeInstanceOf(HarnessConflict);
    await expect(library.saveRecipe(user.id, restricted.harness.id, restricted.revision.id, 'Needs preparation', null)).rejects.toBeInstanceOf(HarnessConflict);
    const passive = await prepare('Passive source', 'passive');
    await recordPass('codex', passive);
    await library.setDefault(user.id, passive.harness.id, codexDefault.version, 'codex', false);
    const removed = await library.saveRecipe(user.id, passive.harness.id, passive.revision.id, 'Passive source', null);
    expect(removed.recipe).toBeNull();
  });
});
