import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@manusru/db';
import { ExecutionSnapshotSchema, MODEL_METADATA_VERSION, OPENCODE_ADAPTER_VERSION,
  OPENCODE_PARSER_VERSION, OPENCODE_OUTPUT_TOKEN_BUDGET, type ExecutionSnapshot } from '@manusru/shared';
import { FmSettingsService } from '../services/fm-settings.js';
import { HarnessLibrary } from '../services/harness-library.js';
import { preparationFingerprint } from '../services/harness-preparation-state.js';
import { registryVersion } from '../services/harness-selection.js';
import { authorizeRuntimeLaunch, ownerRuntimeSetting, requirePersonalReady, settlePersonalCheck } from '../services/runtime-admission.js';
import { testRuntimeAsset, testRuntimeConfig } from './personal-runtime-fixture.js';

const db = new PrismaClient();
const fm = new FmSettingsService(db, '44'.repeat(32));
const opencodeAsset = { ...testRuntimeAsset, expectedTemplateId: 'opencode-template',
  selector: 'opencode-template:build-00000000-0000-4000-8000-000000000000', cliVersion: '1.18.35' };
const opencodeConfig = { asset: opencodeAsset, maxMs: 120000, reason: null };
const configs = { hermes: { asset: null, maxMs: 120000, reason: 'Hermes asset не настроен' }, claude: testRuntimeConfig, codex: { asset: null, maxMs: 120000, reason: 'Codex asset не настроен' }, opencode: opencodeConfig };
const library = new HarnessLibrary(db, testRuntimeAsset.selector, true, testRuntimeConfig, configs);
const users: string[] = [];

/** Synthetic receipt reconstruction for DB authority only; not a native CLI success. */
async function recordedPass(userId: string) {
  const setting = await db.$transaction((tx) => ownerRuntimeSetting(tx, userId, 'opencode'));
  const credential = await db.fmSettings.findUniqueOrThrow({ where: { userId } });
  const checkId = randomUUID();
  const snapshot: Extract<ExecutionSnapshot, { schemaVersion: 6 }> = {
    schemaVersion: 6, runtimeId: 'opencode', purpose: 'runtime_validation', templateReference: opencodeAsset.selector,
    registryVersion: registryVersion(opencodeAsset.selector), modelId: credential.model, contextLength: 196608,
    modelMetadataVersion: MODEL_METADATA_VERSION, outputTokenBudget: OPENCODE_OUTPUT_TOKEN_BUDGET,
    adapterVersion: OPENCODE_ADAPTER_VERSION, parserVersion: OPENCODE_PARSER_VERSION,
    asset: opencodeAsset, material: null, nonce: 'a'.repeat(48), authorization: {
      checkId, settingsVersion: setting.settingsVersion, configurationGeneration: credential.configurationGeneration },
  };
  const task = await db.task.create({ data: { userId, purpose: 'runtime_validation', inputText: 'synthetic DB receipt',
    status: 'completed', cleanupState: 'confirmed', executionSnapshot: snapshot } });
  await db.personalRuntimeValidation.create({ data: { id: checkId, userId, runtimeId: 'opencode', taskId: task.id,
    settingsVersion: setting.settingsVersion, configurationGeneration: credential.configurationGeneration,
    modelId: credential.model, status: 'succeeded', checkedAt: new Date() } });
  await db.userRuntimeSetting.update({ where: { userId_runtimeId: { userId, runtimeId: 'opencode' } }, data: { latestCheckId: checkId } });
  return { checkId, taskId: task.id, snapshot };
}

describe.skipIf(process.env.RUN_DB_TESTS !== '1')('OpenCode owner authority with PostgreSQL', () => {
  beforeAll(async () => { await db.$connect(); });
  afterAll(async () => {
    await db.task.deleteMany({ where: { userId: { in: users } } });
    await db.harnessValidation.deleteMany({ where: { userId: { in: users } } });
    await db.user.deleteMany({ where: { id: { in: users } } });
    await db.$disconnect();
  });
  it('requires its own enabled current check and keeps default-only edits independent', async () => {
    const user = await db.user.create({ data: { email: `${randomUUID()}@test.example`, name: 'OpenCode authority' } });
    users.push(user.id);
    const initial = await library.list(user.id);
    await fm.put(user.id, 'synthetic-key', 'MiniMaxAI/MiniMax-M2.5');
    const disabled = await db.$transaction((tx) => ownerRuntimeSetting(tx, user.id, 'opencode'));
    expect(disabled).toMatchObject({ enabled: false, latestCheckId: null, defaultHarnessId: null });
    const selected = await library.create(user.id, 'OpenCode chosen', 'Selected');
    const input = { userId: user.id, text: 'work', template: null, executionMode: 'live' as const,
      selection: { runtimeId: 'opencode' as const, harnessRevisionId: selected.currentRevisionId! },
      templateReference: opencodeAsset.selector, modelId: '' };
    await expect(authorizeRuntimeLaunch(db, fm, input, configs)).rejects.toThrow();
    await db.userRuntimeSetting.update({ where: { userId_runtimeId: { userId: user.id, runtimeId: 'opencode' } },
      data: { enabled: true, settingsVersion: { increment: 1 } } });
    await expect(authorizeRuntimeLaunch(db, fm, input, configs)).rejects.toThrow();
    const { checkId, taskId, snapshot } = await recordedPass(user.id);
    expect(ExecutionSnapshotSchema.parse(snapshot)).toMatchObject({ schemaVersion: 6, material: null });
    const changed = await library.setDefault(user.id, selected.id, initial.preference.version, 'opencode', false);
    expect(changed.runtimeId).toBe('claude');
    expect(changed.harnessId).toBe(initial.preference.harnessId);
    await expect(db.$transaction((tx) => requirePersonalReady(tx, user.id, opencodeAsset.selector, opencodeConfig, 'opencode'))).resolves.toBeDefined();
    const launched = await authorizeRuntimeLaunch(db, fm, input, configs);
    expect(launched.snapshot).toMatchObject({ schemaVersion: 6, runtimeId: 'opencode', outputTokenBudget: 32000,
      authorization: { checkId }, material: { harnessRevisionId: selected.currentRevisionId } });
    await db.task.update({ where: { id: taskId }, data: { executionSnapshot: { ...snapshot, outputTokenBudget: 64000 } } });
    await expect(db.$transaction((tx) => requirePersonalReady(tx, user.id, opencodeAsset.selector, opencodeConfig, 'opencode'))).rejects.toThrow();
  });
  it('keeps a newer OpenCode check authoritative when an older check settles late, then revokes on FM changes', async () => {
    const user = await db.user.create({ data: { email: `${randomUUID()}@test.example`, name: 'OpenCode check race' } });
    users.push(user.id);
    await library.list(user.id);
    await fm.put(user.id, 'synthetic-key', 'MiniMaxAI/MiniMax-M2.5');
    await db.$transaction((tx) => ownerRuntimeSetting(tx, user.id, 'opencode'));
    await db.userRuntimeSetting.update({ where: { userId_runtimeId: { userId: user.id, runtimeId: 'opencode' } },
      data: { enabled: true, settingsVersion: { increment: 1 } } });
    const old = await recordedPass(user.id);
    const latest = await recordedPass(user.id);
    await db.personalRuntimeValidation.update({ where: { id: old.checkId }, data: { status: 'pending', checkedAt: null } });
    await db.personalRuntimeValidation.update({ where: { id: latest.checkId }, data: { status: 'pending', checkedAt: null } });
    await db.task.update({ where: { id: latest.taskId }, data: { status: 'pending', cleanupState: 'not_needed' } });
    await settlePersonalCheck(db, user.id, old.checkId);
    await expect(db.$transaction((tx) => requirePersonalReady(tx, user.id, opencodeAsset.selector, opencodeConfig, 'opencode'))).rejects.toThrow();
    expect((await db.userRuntimeSetting.findUniqueOrThrow({ where: { userId_runtimeId: { userId: user.id, runtimeId: 'opencode' } } })).latestCheckId).toBe(latest.checkId);
    await db.task.update({ where: { id: latest.taskId }, data: { status: 'completed', cleanupState: 'confirmed' } });
    await settlePersonalCheck(db, user.id, latest.checkId);
    expect((await db.$transaction((tx) => requirePersonalReady(tx, user.id, opencodeAsset.selector, opencodeConfig, 'opencode'))).check.id).toBe(latest.checkId);
    await fm.put(user.id, 'replacement-key', 'MiniMaxAI/MiniMax-M2.5');
    await expect(db.$transaction((tx) => requirePersonalReady(tx, user.id, opencodeAsset.selector, opencodeConfig, 'opencode'))).rejects.toThrow();
    await fm.put(user.id, undefined, 'Qwen/Qwen3-235B-A22B');
    await expect(db.$transaction((tx) => requirePersonalReady(tx, user.id, opencodeAsset.selector, opencodeConfig, 'opencode'))).rejects.toThrow();
  });
  it('refuses a foreign-owner receipt and a public-purpose task despite a succeeded check row', async () => {
    const owner = await db.user.create({ data: { email: `${randomUUID()}@test.example`, name: 'OpenCode owner' } });
    const foreign = await db.user.create({ data: { email: `${randomUUID()}@test.example`, name: 'Foreign owner' } });
    users.push(owner.id, foreign.id);
    await library.list(owner.id);
    await fm.put(owner.id, 'synthetic-key', 'MiniMaxAI/MiniMax-M2.5');
    await db.$transaction((tx) => ownerRuntimeSetting(tx, owner.id, 'opencode'));
    await db.userRuntimeSetting.update({ where: { userId_runtimeId: { userId: owner.id, runtimeId: 'opencode' } },
      data: { enabled: true, settingsVersion: { increment: 1 } } });
    const check = await recordedPass(owner.id);
    const ready = () => db.$transaction((tx) => requirePersonalReady(tx, owner.id, opencodeAsset.selector, opencodeConfig, 'opencode'));
    await db.task.update({ where: { id: check.taskId }, data: { userId: foreign.id } });
    await expect(ready()).rejects.toThrow();
    await db.task.update({ where: { id: check.taskId }, data: { userId: owner.id, purpose: 'user' } });
    await expect(ready()).rejects.toThrow();
    await db.task.update({ where: { id: check.taskId }, data: { purpose: 'runtime_validation' } });
    await expect(ready()).resolves.toBeDefined();
  });
  it('invalidates OpenCode recipe eligibility after recipe or source changes', async () => {
    const user = await db.user.create({ data: { email: `${randomUUID()}@test.example`, name: 'OpenCode recipe drift' } });
    users.push(user.id);
    await library.list(user.id);
    await fm.put(user.id, 'synthetic-key', 'MiniMaxAI/MiniMax-M2.5');
    await db.$transaction((tx) => ownerRuntimeSetting(tx, user.id, 'opencode'));
    await db.userRuntimeSetting.update({ where: { userId_runtimeId: { userId: user.id, runtimeId: 'opencode' } },
      data: { enabled: true, settingsVersion: { increment: 1 } } });
    await recordedPass(user.id);
    const harness = await library.create(user.id, 'OpenCode recipe', 'instructions');
    const recipe = { schemaVersion: 1 as const, steps: ['echo ready'], cwd: '/workspace', timeoutMs: 300000 };
    const source = await db.harnessSource.create({ data: { userId: user.id, sourceKind: 'upload', sourceRef: 'selected',
      transportDigest: 'a'.repeat(64), contentDigest: 'b'.repeat(64), manifest: { format: 'skill', eligibility: 'passive' }, bundle: Buffer.from('selected') } });
    await db.harnessRevision.update({ where: { id: harness.currentRevisionId! }, data: { sourceId: source.id } });
    const first = await library.saveRecipe(user.id, harness.id, harness.currentRevisionId!, 'OpenCode recipe', recipe);
    const fingerprint = preparationFingerprint({ harnessId: harness.id, recipe, sourceDigest: source.contentDigest, entries: [],
      asset: opencodeAsset, modelId: 'MiniMaxAI/MiniMax-M2.5', runtimeId: 'opencode' });
    await db.harnessValidation.create({ data: { userId: user.id, harnessRevisionId: first.id, kind: 'preparation', fingerprint,
      expectedConfig: { runtimeId: 'opencode' }, status: 'succeeded', cleanupState: 'confirmed', deadlineAt: new Date(Date.now() + 60000) } });
    const input = { userId: user.id, text: 'work', template: null, executionMode: 'live' as const,
      selection: { runtimeId: 'opencode' as const, harnessRevisionId: first.id }, templateReference: opencodeAsset.selector, modelId: '' };
    await expect(authorizeRuntimeLaunch(db, fm, input, configs)).resolves.toBeDefined();
    const replacement = await db.harnessSource.create({ data: { userId: user.id, sourceKind: 'upload', sourceRef: 'new selected',
      transportDigest: 'c'.repeat(64), contentDigest: 'd'.repeat(64), manifest: { format: 'skill', eligibility: 'passive' }, bundle: Buffer.from('new selected') } });
    await db.harnessRevision.update({ where: { id: first.id }, data: { sourceId: replacement.id } });
    await expect(authorizeRuntimeLaunch(db, fm, input, configs)).rejects.toThrow();
    await db.harnessRevision.update({ where: { id: first.id }, data: { sourceId: source.id } });
    await expect(authorizeRuntimeLaunch(db, fm, input, configs)).resolves.toBeDefined();
    const changed = await library.saveRecipe(user.id, harness.id, first.id, 'OpenCode recipe', { ...recipe, steps: ['echo changed'] });
    await expect(authorizeRuntimeLaunch(db, fm, { ...input, selection: { ...input.selection, harnessRevisionId: changed.id } }, configs)).rejects.toThrow();
  });
});
