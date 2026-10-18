import { randomBytes, randomUUID } from 'node:crypto';
import type { Prisma, PrismaClient } from '@manusru/db';
import { CLAUDE_ADAPTER_VERSION, CLAUDE_PARSER_VERSION, OPENCODE_ADAPTER_VERSION, OPENCODE_PARSER_VERSION,
  OPENCODE_OUTPUT_TOKEN_BUDGET, HERMES_ADAPTER_VERSION, HERMES_PARSER_VERSION, ExecutionSnapshotV7Schema, ExecutionSnapshotV4Schema, ExecutionSnapshotV5Schema, ExecutionSnapshotV6Schema,
  MODEL_METADATA_VERSION, RuntimeAssetSchema, executionMaterialOf, modelContextLength, type ExecutionSnapshot } from '@manusru/shared';
import { helperDigest, webMcpAssetDigest, webMcpConfigDigest } from '@manusru/sandbox';
import { loadWebCapabilityPolicy } from './web-policy.js';
import { createSelectedTaskInTransaction, registryVersion, type SelectedTaskInput } from './harness-selection.js';
import { ensureBase, HarnessConflict, lockHarnessOwner } from './harness-library.js';
import type { PreparationConfig } from './harness-preparation-config.js';
import type { FmSettingsService } from './fm-settings.js';
import { ownerValidationSlotBusy } from './validation-admission.js';
import { getRuntimeDescriptor, type SupportedRuntimeId } from './runtime-registry.js';
import type { RuntimeConfigs } from './runtime-configs.js';

export class RuntimeUnavailable extends Error {}
const REVOKED_CREDENTIAL_REASON = 'Провайдер явно отклонил текущий ключ';
const CLEANUP_FAILED_REASON = 'Очистка среды не завершена';

/** The probe Task snapshot is the single stored source of nonsecret runtime provenance. */
export function runtimeIdentityMatches(snapshot: unknown, model: string, templateReference: string, config: PreparationConfig,
  authority?: { checkId: string; settingsVersion: number; configurationGeneration: string }, runtimeId: SupportedRuntimeId = 'claude') {
  if (!config.asset || config.asset.selector !== templateReference || config.asset.helperSha256 !== helperDigest()) return false;
  const parsed = runtimeId === 'claude' ? ExecutionSnapshotV4Schema.safeParse(snapshot) : runtimeId === 'codex'
    ? ExecutionSnapshotV5Schema.safeParse(snapshot) : runtimeId === 'hermes' ? ExecutionSnapshotV7Schema.safeParse(snapshot) : ExecutionSnapshotV6Schema.safeParse(snapshot);
  if (!parsed.success || parsed.data.purpose !== 'runtime_validation' || executionMaterialOf(parsed.data) !== null) return false;
  const currentContext = modelContextLength(model);
  if (currentContext === null) return false;
  const candidate = parsed.data;
  return candidate.templateReference === templateReference
    && candidate.registryVersion === registryVersion(templateReference)
    && candidate.modelId === model && candidate.contextLength === currentContext
    && candidate.modelMetadataVersion === MODEL_METADATA_VERSION
    && (runtimeId !== 'opencode' || ('outputTokenBudget' in candidate && candidate.outputTokenBudget === OPENCODE_OUTPUT_TOKEN_BUDGET))
    && candidate.adapterVersion === getRuntimeDescriptor(runtimeId).adapterVersion && candidate.parserVersion === getRuntimeDescriptor(runtimeId).parserVersion
    && (!authority || (candidate.authorization.checkId === authority.checkId
      && candidate.authorization.settingsVersion === authority.settingsVersion
      && candidate.authorization.configurationGeneration === authority.configurationGeneration))
    && JSON.stringify(RuntimeAssetSchema.parse(candidate.asset)) === JSON.stringify(RuntimeAssetSchema.parse(config.asset));
}

export async function ownerRuntimeSetting(tx: Prisma.TransactionClient, userId: string, runtimeId: SupportedRuntimeId = 'claude') {
  const preference = await ensureBase(tx, userId);
  const claude = await tx.userRuntimeSetting.upsert({ where: { userId_runtimeId: { userId, runtimeId: 'claude' } },
    create: { userId, runtimeId: 'claude', enabled: true, defaultHarnessId: preference.runtimeId === 'claude' ? preference.harnessId : null },
    update: {} });
  if (runtimeId === 'claude') return claude;
  return tx.userRuntimeSetting.upsert({ where: { userId_runtimeId: { userId, runtimeId } },
    create: { userId, runtimeId, enabled: false, defaultHarnessId: null }, update: {} });
}

export async function requirePersonalReady(tx: Prisma.TransactionClient, userId: string,
  templateReference: string, config: PreparationConfig, runtimeId: SupportedRuntimeId = 'claude') {
  const setting = await ownerRuntimeSetting(tx, userId, runtimeId);
  if (!setting.enabled || !setting.latestCheckId) throw new RuntimeUnavailable(`Проверьте личную среду ${runtimeId} в настройках`);
  const check = await tx.personalRuntimeValidation.findFirst({ where: { id: setting.latestCheckId, userId, runtimeId }, include: { task: true } });
  const fm = await tx.fmSettings.findUnique({ where: { userId } });
  if (!fm) throw new RuntimeUnavailable('Добавьте личный ключ FM');
  if (modelContextLength(fm.model) === null) throw new RuntimeUnavailable('Контекст выбранной модели неизвестен');
  if (!check || check.settingsVersion !== setting.settingsVersion || check.configurationGeneration !== fm.configurationGeneration
    || check.modelId !== fm.model || check.status !== 'succeeded' || !check.checkedAt
    || check.task.userId !== userId || check.task.purpose !== 'runtime_validation' || check.task.status !== 'completed'
    || check.task.cleanupState !== 'confirmed'
    || !runtimeIdentityMatches(check.task.executionSnapshot, fm.model, templateReference, config,
      { checkId: check.id, settingsVersion: check.settingsVersion, configurationGeneration: check.configurationGeneration }, runtimeId))
    throw new RuntimeUnavailable(`Последняя личная проверка ${runtimeId} не соответствует текущей среде`);
  return { setting, check, fm };
}

export async function authorizeRuntimeLaunch(db: PrismaClient, fmSettings: FmSettingsService,
  input: SelectedTaskInput, configs: PreparationConfig | RuntimeConfigs,
  webPolicy = loadWebCapabilityPolicy()) {
  return db.$transaction(async (tx) => {
    await lockHarnessOwner(tx, input.userId);
    const preference = await ensureBase(tx, input.userId);
    const runtimeId: string = input.selection.runtimeId ?? preference.runtimeId;
    if (runtimeId !== 'claude' && runtimeId !== 'codex' && runtimeId !== 'opencode' && runtimeId !== 'hermes') throw new RuntimeUnavailable('Среда недоступна');
    const config = 'claude' in configs ? configs[runtimeId] : configs;
    const templateReference = config.asset?.selector ?? input.templateReference;
    const { setting, check, fm } = await requirePersonalReady(tx, input.userId, templateReference, config, runtimeId);
    const contextLength = modelContextLength(fm.model);
    if (!contextLength) throw new RuntimeUnavailable('Контекст выбранной модели неизвестен');
    if (!config.asset || config.asset.selector !== templateReference || config.asset.helperSha256 !== helperDigest())
      throw new RuntimeUnavailable('Наблюдаемая сборка среды недоступна');
    let apiKey: string;
    try { apiKey = fmSettings.decrypt(input.userId, fm); }
    catch { throw new RuntimeUnavailable('Ключ FM повреждён или недоступен'); }
    const { task, snapshot: plan, material } = await createSelectedTaskInTransaction(tx, { ...input, templateReference, modelId: fm.model, preparationConfig: config, runtimeId });
    const common = { purpose: 'user' as const,
      templateReference, registryVersion: registryVersion(templateReference),
      modelId: fm.model, contextLength, modelMetadataVersion: MODEL_METADATA_VERSION,
      asset: config.asset,
      authorization: { checkId: check.id, settingsVersion: setting.settingsVersion,
        configurationGeneration: fm.configurationGeneration } };
    let webAvailable = false;
    if (webPolicy.enabled && webPolicy.accountId && (runtimeId !== 'hermes' || config.asset.webMcpClientQualification)) {
      const account = await tx.webProviderAccountPolicy.findUnique({ where: { id: webPolicy.accountId } });
      if (account?.enabled && account.revision === webPolicy.revision) {
        const spent = await tx.webRequestReceipt.aggregate({ where: { accountId: webPolicy.accountId },
          _sum: { searchUnits: true, fetchUnits: true } });
        webAvailable = (spent._sum.searchUnits ?? 0) < account.searchCap && (spent._sum.fetchUnits ?? 0) < account.fetchCap;
      }
    }
    const web = webAvailable ? { web: { version: 1 as const,
      ...(runtimeId === 'claude' ? {} : { runtimeId: runtimeId as 'codex' | 'opencode' | 'hermes' }),
      providerAccountId: webPolicy.accountId!, policyRevision: webPolicy.revision,
      bundleDigest: webMcpAssetDigest(), configDigest: webMcpConfigDigest(runtimeId), generation: randomUUID() } } : {};
    const snapshot: ExecutionSnapshot = runtimeId === 'hermes'
      ? { ...common, ...web, schemaVersion: 7, runtimeId, adapterVersion: HERMES_ADAPTER_VERSION, parserVersion: HERMES_PARSER_VERSION, material }
      : runtimeId === 'opencode'
      ? { ...common, ...web, schemaVersion: 6, runtimeId, adapterVersion: OPENCODE_ADAPTER_VERSION,
        parserVersion: OPENCODE_PARSER_VERSION, outputTokenBudget: OPENCODE_OUTPUT_TOKEN_BUDGET, material }
      : runtimeId === 'codex'
      ? { ...common, ...web, schemaVersion: 5, runtimeId, adapterVersion: 's4b-codex-shell-v2', parserVersion: 's4b-codex-json', material }
      : { ...common, schemaVersion: 4, runtimeId, adapterVersion: CLAUDE_ADAPTER_VERSION, parserVersion: CLAUDE_PARSER_VERSION, executionPlan: plan!,
        ...web };
    await tx.task.update({ where: { id: task.id }, data: { executionSnapshot: snapshot as Prisma.InputJsonValue } });
    return { task, snapshot, credential: { apiKey, model: fm.model } };
  });
}

export async function startPersonalCheck(db: PrismaClient, fmSettings: FmSettingsService, userId: string,
  expectedSettingsVersion: number, templateReference: string, config: PreparationConfig, runtimeId: SupportedRuntimeId = 'claude') {
  return db.$transaction(async (tx) => {
    await lockHarnessOwner(tx, userId);
    const setting = await ownerRuntimeSetting(tx, userId, runtimeId);
    if (!setting.enabled || setting.settingsVersion !== expectedSettingsVersion) throw new HarnessConflict('Настройки среды изменились');
    if (await ownerValidationSlotBusy(tx, userId)) throw new HarnessConflict('Сначала завершите предыдущую проверку и очистку');
    const fm = await tx.fmSettings.findUnique({ where: { userId } });
    if (!fm) throw new RuntimeUnavailable('Добавьте личный ключ FM');
    const contextLength = modelContextLength(fm.model);
    if (!contextLength) throw new RuntimeUnavailable('Контекст выбранной модели неизвестен');
    if (!config.asset || config.asset.selector !== templateReference || config.asset.helperSha256 !== helperDigest())
      throw new RuntimeUnavailable('Наблюдаемая сборка среды недоступна');
    let apiKey: string;
    try { apiKey = fmSettings.decrypt(userId, fm); }
    catch { throw new RuntimeUnavailable('Ключ FM повреждён или недоступен'); }
    const checkId = randomUUID();
    const nonce = randomBytes(24).toString('hex');
    const common = { purpose: 'runtime_validation' as const,
      templateReference, registryVersion: registryVersion(templateReference), modelId: fm.model,
      contextLength, modelMetadataVersion: MODEL_METADATA_VERSION,
      asset: config.asset, nonce,
      authorization: { checkId, settingsVersion: setting.settingsVersion,
        configurationGeneration: fm.configurationGeneration } };
    const snapshot: ExecutionSnapshot = runtimeId === 'hermes'
      ? { ...common, schemaVersion: 7, runtimeId, adapterVersion: HERMES_ADAPTER_VERSION, parserVersion: HERMES_PARSER_VERSION, material: null }
      : runtimeId === 'opencode'
      ? { ...common, schemaVersion: 6, runtimeId, adapterVersion: OPENCODE_ADAPTER_VERSION,
        parserVersion: OPENCODE_PARSER_VERSION, outputTokenBudget: OPENCODE_OUTPUT_TOKEN_BUDGET, material: null }
      : runtimeId === 'codex'
      ? { ...common, schemaVersion: 5, runtimeId, adapterVersion: 's4b-codex-shell-v2', parserVersion: 's4b-codex-json', material: null }
      : { ...common, schemaVersion: 4, runtimeId, adapterVersion: CLAUDE_ADAPTER_VERSION, parserVersion: CLAUDE_PARSER_VERSION, executionPlan: null };
    const text = runtimeId === 'hermes'
      ? 'Use your terminal tool to run /bin/bash /tmp/manus-personal-runtime-probe.sh. Then reply briefly.'
      : runtimeId === 'opencode'
      ? 'Use your bash shell tool to run /bin/bash /tmp/manus-personal-runtime-probe.sh. Then reply briefly.'
      : runtimeId === 'codex'
      ? 'Use your shell command tool to run /bin/bash /tmp/manus-personal-runtime-probe.sh. Then reply briefly.'
      : 'Use the Bash tool to run /bin/bash /tmp/manus-personal-runtime-probe.sh. Then reply briefly.';
    const task = await tx.task.create({ data: { userId, purpose: 'runtime_validation', inputText: text,
      executionMode: 'live', status: 'pending', executionSnapshot: snapshot as Prisma.InputJsonValue,
      lifecycleVersion: 2, cleanupState: 'not_needed', executionDeadlineAt: new Date(Date.now() + 120_000) } });
    await tx.personalRuntimeValidation.create({ data: { id: checkId, userId, runtimeId, taskId: task.id,
      settingsVersion: setting.settingsVersion, configurationGeneration: fm.configurationGeneration, modelId: fm.model } });
    await tx.userRuntimeSetting.update({ where: { userId_runtimeId: { userId, runtimeId } }, data: { latestCheckId: checkId } });
    return { task, checkId, snapshot, credential: { apiKey, model: fm.model } };
  });
}

export async function settlePersonalCheck(db: PrismaClient, userId: string, checkId: string) {
  await db.$transaction(async (tx) => {
    await lockHarnessOwner(tx, userId);
    const check = await tx.personalRuntimeValidation.findFirst({ where: { id: checkId, userId }, include: { task: true } });
    if (!check || check.task.userId !== userId || check.task.purpose !== 'runtime_validation') return;
    // Execution outcome is historical. Current readiness is checked separately against
    // latestCheckId, settingsVersion, generation and the current runtime identity.
    if (check.status === 'succeeded' || (check.status === 'failed' && check.reason !== CLEANUP_FAILED_REASON)) return;
    const succeeded = check.task.userId === userId && check.task.purpose === 'runtime_validation'
      && check.task.status === 'completed' && check.task.cleanupState === 'confirmed';
    const pending = ['pending', 'creating_sandbox', 'executing'].includes(check.task.status) || ['unknown', 'pending'].includes(check.task.cleanupState);
    const status = pending ? 'pending' : succeeded ? 'succeeded' : 'failed';
    const reason = pending || succeeded ? null : check.task.cleanupState === 'failed' ? CLEANUP_FAILED_REASON : `Проверка ${check.runtimeId} не прошла`;
    if (status === check.status && reason === check.reason && (pending || check.checkedAt)) return;
    await tx.personalRuntimeValidation.update({ where: { id: checkId }, data: { status, reason,
      checkedAt: pending ? check.checkedAt : check.checkedAt ?? new Date() } });
  });
}

export async function invalidateCurrentCredentialCheck(db: PrismaClient, userId: string,
  authority: { checkId: string; settingsVersion: number; configurationGeneration: string }, runtimeId: SupportedRuntimeId = 'claude') {
  await db.$transaction(async (tx) => {
    await lockHarnessOwner(tx, userId);
    const setting = await tx.userRuntimeSetting.findUnique({ where: { userId_runtimeId: { userId, runtimeId } } });
    if (!setting?.enabled || setting.latestCheckId !== authority.checkId || setting.settingsVersion !== authority.settingsVersion) return;
    const fm = await tx.fmSettings.findUnique({ where: { userId } });
    if (fm?.configurationGeneration !== authority.configurationGeneration) return;
    await tx.personalRuntimeValidation.updateMany({ where: { id: authority.checkId, userId, runtimeId,
      configurationGeneration: authority.configurationGeneration, settingsVersion: authority.settingsVersion,
      status: 'succeeded' }, data: { status: 'failed', reason: REVOKED_CREDENTIAL_REASON } });
  });
}
