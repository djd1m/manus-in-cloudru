import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@manusru/db';
import { ExecutionSnapshotSchema, MODEL_METADATA_VERSION, HERMES_ADAPTER_VERSION,
  HERMES_PARSER_VERSION, OPENCODE_ADAPTER_VERSION, OPENCODE_PARSER_VERSION, OPENCODE_OUTPUT_TOKEN_BUDGET,
  type ExecutionSnapshot } from '@manusru/shared';
import { FmSettingsService } from '../services/fm-settings.js';
import { TaskRepository } from '../services/task-repository.js';
import { HarnessLibrary } from '../services/harness-library.js';
import { preparationFingerprint } from '../services/harness-preparation-state.js';
import { registryVersion } from '../services/harness-selection.js';
import { authorizeRuntimeLaunch, ownerRuntimeSetting, requirePersonalReady, settlePersonalCheck } from '../services/runtime-admission.js';
import { testProbeSnapshot, testRuntimeAsset, testRuntimeConfig } from './personal-runtime-fixture.js';
import { getWebAvailability } from '../services/web-policy.js';
import { webMcpConfigDigest } from '@manusru/sandbox';

const db = new PrismaClient();
const fm = new FmSettingsService(db, '44'.repeat(32));
const hermesAsset = { ...testRuntimeAsset, expectedTemplateId: 'hermes-template',
  selector: 'hermes-template:build-00000000-0000-4000-8000-000000000000', cliVersion: 'Hermes Agent vunknown (2026.9.24)' };
const hermesConfig = { asset: hermesAsset, maxMs: 120000, reason: null };
const codexAsset = { ...testRuntimeAsset, expectedTemplateId: 'codex-template',
  selector: 'codex-template:build-00000000-0000-4000-8000-000000000000', cliVersion: '0.162.1' };
const opencodeAsset = { ...testRuntimeAsset, expectedTemplateId: 'opencode-template',
  selector: 'opencode-template:build-00000000-0000-4000-8000-000000000000', cliVersion: '1.18.35' };
const configs = { claude: testRuntimeConfig, codex: { asset: codexAsset, maxMs: 120000, reason: null },
  opencode: { asset: opencodeAsset, maxMs: 120000, reason: null }, hermes: hermesConfig };
const qualifiedHermesAsset = { ...hermesAsset, webMcpClientQualification: { lockSha256: '1'.repeat(64),
  projectSha256: '2'.repeat(64), parentImageDigest: `sha256:${'3'.repeat(64)}`, patchSha256: '4'.repeat(64) } };
const qualifiedConfigs = { ...configs, hermes: { ...hermesConfig, asset: qualifiedHermesAsset } };
const library = new HarnessLibrary(db, testRuntimeAsset.selector, true, testRuntimeConfig, configs);
const users: string[] = [];

/** Synthetic receipt reconstruction for DB authority only; not a native CLI success. */
async function recordedPass(userId: string, asset = hermesAsset) {
  const setting = await db.$transaction((tx) => ownerRuntimeSetting(tx, userId, 'hermes'));
  const credential = await db.fmSettings.findUniqueOrThrow({ where: { userId } });
  const checkId = randomUUID();
  const snapshot: Extract<ExecutionSnapshot, { schemaVersion: 7 }> = {
    schemaVersion: 7, runtimeId: 'hermes', purpose: 'runtime_validation', templateReference: hermesAsset.selector,
    registryVersion: registryVersion(hermesAsset.selector), modelId: credential.model, contextLength: 196608,
    modelMetadataVersion: MODEL_METADATA_VERSION,
    adapterVersion: HERMES_ADAPTER_VERSION, parserVersion: HERMES_PARSER_VERSION,
    asset, material: null, nonce: 'a'.repeat(48), authorization: {
      checkId, settingsVersion: setting.settingsVersion, configurationGeneration: credential.configurationGeneration },
  };
  const task = await db.task.create({ data: { userId, purpose: 'runtime_validation', inputText: 'synthetic DB receipt',
    status: 'completed', cleanupState: 'confirmed', executionSnapshot: snapshot } });
  await db.personalRuntimeValidation.create({ data: { id: checkId, userId, runtimeId: 'hermes', taskId: task.id,
    settingsVersion: setting.settingsVersion, configurationGeneration: credential.configurationGeneration,
    modelId: credential.model, status: 'succeeded', checkedAt: new Date() } });
  await db.userRuntimeSetting.update({ where: { userId_runtimeId: { userId, runtimeId: 'hermes' } }, data: { latestCheckId: checkId } });
  return { checkId, taskId: task.id, snapshot };
}

async function recordedOtherPass(userId: string, runtimeId: 'claude' | 'codex' | 'opencode') {
  const setting = await db.$transaction((tx) => ownerRuntimeSetting(tx, userId, runtimeId));
  const credential = await db.fmSettings.findUniqueOrThrow({ where: { userId } });
  const checkId = randomUUID();
  const asset = runtimeId === 'codex' ? codexAsset : opencodeAsset;
  const common = { purpose: 'runtime_validation' as const, templateReference: asset.selector,
    registryVersion: registryVersion(asset.selector), modelId: credential.model, contextLength: 196608,
    modelMetadataVersion: MODEL_METADATA_VERSION, asset, material: null, nonce: 'a'.repeat(48),
    authorization: { checkId, settingsVersion: setting.settingsVersion, configurationGeneration: credential.configurationGeneration } };
  const snapshot: ExecutionSnapshot = runtimeId === 'claude'
    ? testProbeSnapshot(checkId, setting.settingsVersion, credential.configurationGeneration, credential.model)
    : runtimeId === 'codex' ? { ...common, schemaVersion: 5, runtimeId,
      adapterVersion: 's4b-codex-shell-v2', parserVersion: 's4b-codex-json' }
      : { ...common, schemaVersion: 6, runtimeId, adapterVersion: OPENCODE_ADAPTER_VERSION,
        parserVersion: OPENCODE_PARSER_VERSION, outputTokenBudget: OPENCODE_OUTPUT_TOKEN_BUDGET };
  const task = await db.task.create({ data: { userId, purpose: 'runtime_validation', inputText: 'synthetic DB receipt',
    status: 'completed', cleanupState: 'confirmed', executionSnapshot: snapshot } });
  await db.personalRuntimeValidation.create({ data: { id: checkId, userId, runtimeId, taskId: task.id,
    settingsVersion: setting.settingsVersion, configurationGeneration: credential.configurationGeneration,
    modelId: credential.model, status: 'succeeded', checkedAt: new Date() } });
  await db.userRuntimeSetting.update({ where: { userId_runtimeId: { userId, runtimeId } }, data: { latestCheckId: checkId } });
}

describe.skipIf(process.env.RUN_DB_TESTS !== '1')('Hermes owner authority with PostgreSQL', () => {
  beforeAll(async () => { await db.$connect(); });
  afterAll(async () => {
    await db.task.deleteMany({ where: { userId: { in: users } } });
    await db.harnessValidation.deleteMany({ where: { userId: { in: users } } });
    await db.user.deleteMany({ where: { id: { in: users } } });
    await db.$disconnect();
  });
  it('preserves offline launch across unavailable web policies', async () => {
    const qualifiedLibrary = new HarnessLibrary(db, testRuntimeAsset.selector, true, testRuntimeConfig, qualifiedConfigs);
    const accountId = `s5b-policy-matrix-${randomUUID()}`;
    await db.webProviderAccountPolicy.create({ data: { id: accountId, revision: 'v1', enabled: true, searchCap: 4, fetchCap: 4 } });
    try {
      for (const runtimeId of ['claude', 'codex', 'opencode', 'hermes'] as const) {
        const user = await db.user.create({ data: { email: `${randomUUID()}@test.example`, name: 'Web policy matrix' } });
        users.push(user.id);
        await qualifiedLibrary.list(user.id);
        await fm.put(user.id, 'synthetic-fm-only', 'MiniMaxAI/MiniMax-M2.5');
        const setting = await db.$transaction((tx) => ownerRuntimeSetting(tx, user.id, runtimeId));
        if (!setting.enabled) await db.userRuntimeSetting.update({ where: { userId_runtimeId: { userId: user.id, runtimeId } },
          data: { enabled: true, settingsVersion: { increment: 1 } } });
        if (runtimeId === 'hermes') await recordedPass(user.id, qualifiedHermesAsset);
        else await recordedOtherPass(user.id, runtimeId);
        const harness = await qualifiedLibrary.create(user.id, `${runtimeId} matrix`, 'Use the selected reference.');
        const version = (await qualifiedLibrary.list(user.id)).preference.version;
        await qualifiedLibrary.setDefault(user.id, harness.id, version, runtimeId, true);
        const asset = runtimeId === 'hermes' ? qualifiedHermesAsset : runtimeId === 'codex' ? codexAsset
          : runtimeId === 'opencode' ? opencodeAsset : testRuntimeAsset;
        const templateReference = asset.selector;
        for (const explicit of [false, true]) {
          const offlineIds: string[] = [];
          const selection = explicit ? { runtimeId, harnessRevisionId: harness.currentRevisionId! } : {};
          const input = { userId: user.id, text: 'offline matrix', template: null, executionMode: 'live' as const,
            selection, templateReference, modelId: '' };
          const policy = { enabled: true, accountId, revision: 'v1', apiKey: 'host-only-test-sentinel', searchCap: 4, fetchCap: 4 };
          const cases = [
            { name: 'operator disabled', policy: { ...policy, enabled: false }, reason: 'Веб-доступ не настроен оператором' },
            { name: 'missing account', policy: { ...policy, accountId: undefined }, reason: 'Веб-доступ не настроен оператором' },
            { name: 'configured account row absent', policy: { ...policy, accountId: `absent-${randomUUID()}` }, reason: 'Веб-доступ отключён оператором' },
            { name: 'revision stale', policy: { ...policy, revision: 'stale' }, reason: 'Веб-доступ отключён оператором' },
          ];
          for (const state of cases) {
            expect(await getWebAvailability(db, runtimeId, state.policy, asset)).toEqual({ available: false, reason: state.reason });
            const launched = await authorizeRuntimeLaunch(db, fm, input, qualifiedConfigs, state.policy);
            expect('web' in launched.snapshot, `${runtimeId}/${explicit}/${state.name}`).toBe(false);
            offlineIds.push(launched.task.id);
          }
          await db.webProviderAccountPolicy.update({ where: { id: accountId }, data: { enabled: false } });
          expect(await getWebAvailability(db, runtimeId, policy, asset)).toEqual({ available: false, reason: 'Веб-доступ отключён оператором' });
          const accountDisabled = await authorizeRuntimeLaunch(db, fm, input, qualifiedConfigs, policy);
          expect('web' in accountDisabled.snapshot).toBe(false);
          offlineIds.push(accountDisabled.task.id);
          await db.webProviderAccountPolicy.update({ where: { id: accountId }, data: { enabled: true, searchCap: 0 } });
          expect(await getWebAvailability(db, runtimeId, policy, asset)).toEqual({ available: false, reason: 'Лимит веб-доступа исчерпан' });
          const searchExhausted = await authorizeRuntimeLaunch(db, fm, input, qualifiedConfigs, policy);
          expect('web' in searchExhausted.snapshot).toBe(false);
          offlineIds.push(searchExhausted.task.id);
          await db.webProviderAccountPolicy.update({ where: { id: accountId }, data: { searchCap: 4, fetchCap: 0 } });
          expect(await getWebAvailability(db, runtimeId, policy, asset)).toEqual({ available: false, reason: 'Лимит веб-доступа исчерпан' });
          const fetchExhausted = await authorizeRuntimeLaunch(db, fm, input, qualifiedConfigs, policy);
          expect('web' in fetchExhausted.snapshot).toBe(false);
          offlineIds.push(fetchExhausted.task.id);
          await db.webProviderAccountPolicy.update({ where: { id: accountId }, data: { searchCap: 0 } });
          const bothExhausted = await authorizeRuntimeLaunch(db, fm, input, qualifiedConfigs, policy);
          expect('web' in bothExhausted.snapshot).toBe(false);
          offlineIds.push(bothExhausted.task.id);
          await db.webProviderAccountPolicy.update({ where: { id: accountId }, data: { searchCap: 4, fetchCap: 4 } });
          expect(await getWebAvailability(db, runtimeId, policy, asset)).toEqual({ available: true, reason: null });
          const launched = await authorizeRuntimeLaunch(db, fm, input, qualifiedConfigs, policy);
          expect(ExecutionSnapshotSchema.parse(launched.snapshot)).toMatchObject({ runtimeId, purpose: 'user',
            web: { providerAccountId: accountId, configDigest: webMcpConfigDigest(runtimeId) } });
          expect('web' in launched.snapshot).toBe(true);
          const historical = await db.task.findUniqueOrThrow({ where: { id: launched.task.id } });
          await db.webProviderAccountPolicy.update({ where: { id: accountId }, data: { enabled: false } });
          expect(historical.executionSnapshot).toMatchObject({ web: { providerAccountId: accountId } });
          expect((await db.task.findUniqueOrThrow({ where: { id: launched.task.id } })).executionSnapshot)
            .toEqual(historical.executionSnapshot);
          await db.webProviderAccountPolicy.update({ where: { id: accountId }, data: { enabled: true } });
          for (const id of offlineIds) {
            const read = await db.task.findUniqueOrThrow({ where: { id } });
            expect(ExecutionSnapshotSchema.parse(read.executionSnapshot)).not.toHaveProperty('web');
          }
          const legacyRead = await new TaskRepository(db).getById(offlineIds[0]!);
          expect(legacyRead?.executionSnapshot).not.toHaveProperty('web');
          expect(legacyRead?.executionSnapshot).toMatchObject({ runtimeId, purpose: 'user' });
        }
        const current = await db.userRuntimeSetting.findUniqueOrThrow({ where: { userId_runtimeId: { userId: user.id, runtimeId } } });
        const taskCount = await db.task.count({ where: { userId: user.id } });
        for (const explicit of [false, true]) {
          const input = { userId: user.id, text: 'must refuse without current readiness', template: null,
            executionMode: 'live' as const,
            selection: explicit ? { runtimeId, harnessRevisionId: harness.currentRevisionId! } : {},
            templateReference: asset.selector, modelId: '' };
          await db.userRuntimeSetting.update({ where: { userId_runtimeId: { userId: user.id, runtimeId } }, data: { latestCheckId: null } });
          await expect(authorizeRuntimeLaunch(db, fm, input, qualifiedConfigs)).rejects.toThrow(`Проверьте личную среду ${runtimeId}`);
          await db.userRuntimeSetting.update({ where: { userId_runtimeId: { userId: user.id, runtimeId } }, data: { latestCheckId: current.latestCheckId } });
          await db.personalRuntimeValidation.update({ where: { id: current.latestCheckId! }, data: { status: 'failed' } });
          await expect(authorizeRuntimeLaunch(db, fm, input, qualifiedConfigs)).rejects.toThrow(`Последняя личная проверка ${runtimeId}`);
          await db.personalRuntimeValidation.update({ where: { id: current.latestCheckId! }, data: { status: 'succeeded' } });
          const changedAssetConfigs = { ...qualifiedConfigs, [runtimeId]: { ...qualifiedConfigs[runtimeId],
            asset: { ...asset, operatorAssetRevision: 'changed-observed-build' } } };
          await expect(authorizeRuntimeLaunch(db, fm, input, changedAssetConfigs))
            .rejects.toThrow(`Последняя личная проверка ${runtimeId}`);
        }
        expect(await db.task.count({ where: { userId: user.id } })).toBe(taskCount);
        expect(await db.webRequestReceipt.count({ where: { accountId } })).toBe(0);
      }
      expect(await db.webRequestReceipt.count({ where: { accountId } })).toBe(0);
    } finally { await db.webProviderAccountPolicy.delete({ where: { id: accountId } }); }
  });
  it('refuses unqualified Hermes web while preserving offline launch', async () => {
    const user = await db.user.create({ data: { email: `${randomUUID()}@test.example`, name: 'Offline Hermes web' } });
    users.push(user.id);
    await library.list(user.id);
    await fm.put(user.id, 'synthetic-key', 'MiniMaxAI/MiniMax-M2.5');
    await db.$transaction((tx) => ownerRuntimeSetting(tx, user.id, 'hermes'));
    await db.userRuntimeSetting.update({ where: { userId_runtimeId: { userId: user.id, runtimeId: 'hermes' } },
      data: { enabled: true, settingsVersion: { increment: 1 } } });
    await recordedPass(user.id);
    const selected = await library.create(user.id, 'Offline', 'Original instructions');
    const accountId = `hermes-unqualified-${randomUUID()}`;
    const policy = { enabled: true, accountId, revision: 'v1', apiKey: 'synthetic-host-only', searchCap: 10, fetchCap: 10 };
    await db.webProviderAccountPolicy.create({ data: { id: accountId, enabled: true, revision: 'v1', searchCap: 10, fetchCap: 10 } });
    try {
      expect(await getWebAvailability(db, 'hermes', policy, hermesAsset)).toEqual({ available: false,
        reason: 'Hermes MCP client не подтверждён для наблюдаемой сборки' });
      const launched = await authorizeRuntimeLaunch(db, fm, { userId: user.id, text: 'work', template: null,
        executionMode: 'live', selection: { runtimeId: 'hermes', harnessRevisionId: selected.currentRevisionId! },
        templateReference: hermesAsset.selector, modelId: '' }, configs, policy);
      expect('web' in launched.snapshot).toBe(false);
      expect(await db.webRequestReceipt.count({ where: { accountId } })).toBe(0);
    } finally { await db.webProviderAccountPolicy.delete({ where: { id: accountId } }); }
  });
  it('keeps four populated runtime defaults independent when the global runtime changes', async () => {
    const user = await db.user.create({ data: { email: `${randomUUID()}@test.example`, name: 'Four runtime defaults' } });
    users.push(user.id);
    await library.list(user.id);
    await fm.put(user.id, 'synthetic-key', 'MiniMaxAI/MiniMax-M2.5');
    const ids = ['claude', 'codex', 'opencode', 'hermes'] as const;
    const selected = new Map<string, string>();
    for (const runtimeId of ids) {
      const setting = await db.$transaction((tx) => ownerRuntimeSetting(tx, user.id, runtimeId));
      if (!setting.enabled) await db.userRuntimeSetting.update({ where: { userId_runtimeId: { userId: user.id, runtimeId } },
        data: { enabled: true, settingsVersion: { increment: 1 } } });
      if (runtimeId === 'hermes') await recordedPass(user.id);
      else await recordedOtherPass(user.id, runtimeId);
      const harness = await library.create(user.id, `${runtimeId} own`, `${runtimeId} instructions`);
      selected.set(runtimeId, harness.id);
      const version = (await library.list(user.id)).preference.version;
      await library.setDefault(user.id, harness.id, version, runtimeId, false);
    }
    const rows = await db.userRuntimeSetting.findMany({ where: { userId: user.id } });
    for (const runtimeId of ids) expect(rows.find((row) => row.runtimeId === runtimeId)?.defaultHarnessId).toBe(selected.get(runtimeId));
    expect(new Set(ids.map((runtimeId) => rows.find((row) => row.runtimeId === runtimeId)?.defaultHarnessId)).size).toBe(4);
    const before = await library.list(user.id);
    expect(before.preference.runtimeId).toBe('claude');
    await library.setDefault(user.id, selected.get('hermes')!, before.preference.version, 'hermes', true);
    const after = await library.list(user.id);
    expect(after.preference).toMatchObject({ runtimeId: 'hermes', harnessId: selected.get('hermes') });
    const persisted = await db.userRuntimeSetting.findMany({ where: { userId: user.id } });
    for (const runtimeId of ids) expect(persisted.find((row) => row.runtimeId === runtimeId)?.defaultHarnessId).toBe(selected.get(runtimeId));
  });
  it('requires its own enabled current check and keeps default-only edits independent', async () => {
    const user = await db.user.create({ data: { email: `${randomUUID()}@test.example`, name: 'Hermes authority' } });
    users.push(user.id);
    const initial = await library.list(user.id);
    await fm.put(user.id, 'synthetic-key', 'MiniMaxAI/MiniMax-M2.5');
    const disabled = await db.$transaction((tx) => ownerRuntimeSetting(tx, user.id, 'hermes'));
    expect(disabled).toMatchObject({ enabled: false, latestCheckId: null, defaultHarnessId: null });
    const selected = await library.create(user.id, 'Hermes chosen', 'Selected');
    const input = { userId: user.id, text: 'work', template: null, executionMode: 'live' as const,
      selection: { runtimeId: 'hermes' as const, harnessRevisionId: selected.currentRevisionId! },
      templateReference: hermesAsset.selector, modelId: '' };
    await expect(authorizeRuntimeLaunch(db, fm, input, configs)).rejects.toThrow();
    await db.userRuntimeSetting.update({ where: { userId_runtimeId: { userId: user.id, runtimeId: 'hermes' } },
      data: { enabled: true, settingsVersion: { increment: 1 } } });
    await expect(authorizeRuntimeLaunch(db, fm, input, configs)).rejects.toThrow();
    const { checkId, taskId, snapshot } = await recordedPass(user.id);
    expect(ExecutionSnapshotSchema.parse(snapshot)).toMatchObject({ schemaVersion: 7, material: null });
    const changed = await library.setDefault(user.id, selected.id, initial.preference.version, 'hermes', false);
    expect(changed.runtimeId).toBe('claude');
    expect(changed.harnessId).toBe(initial.preference.harnessId);
    await expect(db.$transaction((tx) => requirePersonalReady(tx, user.id, hermesAsset.selector, hermesConfig, 'hermes'))).resolves.toBeDefined();
    const launched = await authorizeRuntimeLaunch(db, fm, input, configs);
    expect(launched.snapshot).toMatchObject({ schemaVersion: 7, runtimeId: 'hermes',
      authorization: { checkId }, material: { harnessRevisionId: selected.currentRevisionId } });
    await db.task.update({ where: { id: taskId }, data: { executionSnapshot: { ...snapshot, adapterVersion: 'stale-hermes' } } });
    await expect(db.$transaction((tx) => requirePersonalReady(tx, user.id, hermesAsset.selector, hermesConfig, 'hermes'))).rejects.toThrow();
  });
  it('keeps a newer Hermes check authoritative when an older check settles late, then revokes on FM changes', async () => {
    const user = await db.user.create({ data: { email: `${randomUUID()}@test.example`, name: 'Hermes check race' } });
    users.push(user.id);
    await library.list(user.id);
    await fm.put(user.id, 'synthetic-key', 'MiniMaxAI/MiniMax-M2.5');
    await db.$transaction((tx) => ownerRuntimeSetting(tx, user.id, 'hermes'));
    await db.userRuntimeSetting.update({ where: { userId_runtimeId: { userId: user.id, runtimeId: 'hermes' } },
      data: { enabled: true, settingsVersion: { increment: 1 } } });
    const old = await recordedPass(user.id);
    const latest = await recordedPass(user.id);
    await db.personalRuntimeValidation.update({ where: { id: old.checkId }, data: { status: 'pending', checkedAt: null } });
    await db.personalRuntimeValidation.update({ where: { id: latest.checkId }, data: { status: 'pending', checkedAt: null } });
    await db.task.update({ where: { id: latest.taskId }, data: { status: 'pending', cleanupState: 'not_needed' } });
    await settlePersonalCheck(db, user.id, old.checkId);
    await expect(db.$transaction((tx) => requirePersonalReady(tx, user.id, hermesAsset.selector, hermesConfig, 'hermes'))).rejects.toThrow();
    expect((await db.userRuntimeSetting.findUniqueOrThrow({ where: { userId_runtimeId: { userId: user.id, runtimeId: 'hermes' } } })).latestCheckId).toBe(latest.checkId);
    await db.task.update({ where: { id: latest.taskId }, data: { status: 'completed', cleanupState: 'confirmed' } });
    await settlePersonalCheck(db, user.id, latest.checkId);
    expect((await db.$transaction((tx) => requirePersonalReady(tx, user.id, hermesAsset.selector, hermesConfig, 'hermes'))).check.id).toBe(latest.checkId);
    await fm.put(user.id, 'replacement-key', 'MiniMaxAI/MiniMax-M2.5');
    await expect(db.$transaction((tx) => requirePersonalReady(tx, user.id, hermesAsset.selector, hermesConfig, 'hermes'))).rejects.toThrow();
    await fm.put(user.id, undefined, 'Qwen/Qwen3-235B-A22B');
    await expect(db.$transaction((tx) => requirePersonalReady(tx, user.id, hermesAsset.selector, hermesConfig, 'hermes'))).rejects.toThrow();
  });
  it('refuses a foreign-owner receipt and a public-purpose task despite a succeeded check row', async () => {
    const owner = await db.user.create({ data: { email: `${randomUUID()}@test.example`, name: 'Hermes owner' } });
    const foreign = await db.user.create({ data: { email: `${randomUUID()}@test.example`, name: 'Foreign owner' } });
    users.push(owner.id, foreign.id);
    await library.list(owner.id);
    await fm.put(owner.id, 'synthetic-key', 'MiniMaxAI/MiniMax-M2.5');
    await db.$transaction((tx) => ownerRuntimeSetting(tx, owner.id, 'hermes'));
    await db.userRuntimeSetting.update({ where: { userId_runtimeId: { userId: owner.id, runtimeId: 'hermes' } },
      data: { enabled: true, settingsVersion: { increment: 1 } } });
    const check = await recordedPass(owner.id);
    const ready = () => db.$transaction((tx) => requirePersonalReady(tx, owner.id, hermesAsset.selector, hermesConfig, 'hermes'));
    await db.task.update({ where: { id: check.taskId }, data: { userId: foreign.id } });
    await expect(ready()).rejects.toThrow();
    await db.task.update({ where: { id: check.taskId }, data: { userId: owner.id, purpose: 'user' } });
    await expect(ready()).rejects.toThrow();
    await db.task.update({ where: { id: check.taskId }, data: { purpose: 'runtime_validation' } });
    await expect(ready()).resolves.toBeDefined();
  });
  it('invalidates Hermes recipe eligibility after recipe or source changes', async () => {
    const user = await db.user.create({ data: { email: `${randomUUID()}@test.example`, name: 'Hermes recipe drift' } });
    users.push(user.id);
    await library.list(user.id);
    await fm.put(user.id, 'synthetic-key', 'MiniMaxAI/MiniMax-M2.5');
    await db.$transaction((tx) => ownerRuntimeSetting(tx, user.id, 'hermes'));
    await db.userRuntimeSetting.update({ where: { userId_runtimeId: { userId: user.id, runtimeId: 'hermes' } },
      data: { enabled: true, settingsVersion: { increment: 1 } } });
    await recordedPass(user.id);
    const harness = await library.create(user.id, 'Hermes recipe', 'instructions');
    const recipe = { schemaVersion: 1 as const, steps: ['echo ready'], cwd: '/workspace', timeoutMs: 300000 };
    const source = await db.harnessSource.create({ data: { userId: user.id, sourceKind: 'upload', sourceRef: 'selected',
      transportDigest: 'a'.repeat(64), contentDigest: 'b'.repeat(64), manifest: { format: 'skill', eligibility: 'passive' }, bundle: Buffer.from('selected') } });
    await db.harnessRevision.update({ where: { id: harness.currentRevisionId! }, data: { sourceId: source.id } });
    const first = await library.saveRecipe(user.id, harness.id, harness.currentRevisionId!, 'Hermes recipe', recipe);
    const fingerprint = preparationFingerprint({ harnessId: harness.id, recipe, sourceDigest: source.contentDigest, entries: [],
      asset: hermesAsset, modelId: 'MiniMaxAI/MiniMax-M2.5', runtimeId: 'hermes' });
    await db.harnessValidation.create({ data: { userId: user.id, harnessRevisionId: first.id, kind: 'preparation', fingerprint,
      expectedConfig: { runtimeId: 'hermes' }, status: 'succeeded', cleanupState: 'confirmed', deadlineAt: new Date(Date.now() + 60000) } });
    const input = { userId: user.id, text: 'work', template: null, executionMode: 'live' as const,
      selection: { runtimeId: 'hermes' as const, harnessRevisionId: first.id }, templateReference: hermesAsset.selector, modelId: '' };
    await expect(authorizeRuntimeLaunch(db, fm, input, configs)).resolves.toBeDefined();
    const replacement = await db.harnessSource.create({ data: { userId: user.id, sourceKind: 'upload', sourceRef: 'new selected',
      transportDigest: 'c'.repeat(64), contentDigest: 'd'.repeat(64), manifest: { format: 'skill', eligibility: 'passive' }, bundle: Buffer.from('new selected') } });
    await db.harnessRevision.update({ where: { id: first.id }, data: { sourceId: replacement.id } });
    await expect(authorizeRuntimeLaunch(db, fm, input, configs)).rejects.toThrow();
    await db.harnessRevision.update({ where: { id: first.id }, data: { sourceId: source.id } });
    await expect(authorizeRuntimeLaunch(db, fm, input, configs)).resolves.toBeDefined();
    const changed = await library.saveRecipe(user.id, harness.id, first.id, 'Hermes recipe', { ...recipe, steps: ['echo changed'] });
    await expect(authorizeRuntimeLaunch(db, fm, { ...input, selection: { ...input.selection, harnessRevisionId: changed.id } }, configs)).rejects.toThrow();
  });
});
