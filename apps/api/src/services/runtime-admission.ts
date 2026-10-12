import { randomBytes, randomUUID } from 'node:crypto';
import type { Prisma, PrismaClient } from '@manusru/db';
import { CLAUDE_ADAPTER_VERSION, CLAUDE_PARSER_VERSION, ExecutionSnapshotV4Schema,
  MODEL_METADATA_VERSION, RuntimeAssetSchema, modelContextLength, type ExecutionSnapshot } from '@manusru/shared';
import { helperDigest } from '@manusru/sandbox';
import { createSelectedTaskInTransaction, registryVersion, type SelectedTaskInput } from './harness-selection.js';
import { ensureBase, HarnessConflict, lockHarnessOwner } from './harness-library.js';
import type { PreparationConfig } from './harness-preparation-config.js';
import type { FmSettingsService } from './fm-settings.js';
import { ownerValidationSlotBusy } from './validation-admission.js';

export class RuntimeUnavailable extends Error {}
const REVOKED_CREDENTIAL_REASON = 'Провайдер явно отклонил текущий ключ';
const CLEANUP_FAILED_REASON = 'Очистка среды не завершена';

/** The probe Task snapshot is the single stored source of nonsecret runtime provenance. */
export function runtimeIdentityMatches(snapshot: unknown, model: string, templateReference: string, config: PreparationConfig,
  authority?: { checkId: string; settingsVersion: number; configurationGeneration: string }) {
  if (!config.asset || config.asset.selector !== templateReference || config.asset.helperSha256 !== helperDigest()) return false;
  const parsed = ExecutionSnapshotV4Schema.safeParse(snapshot);
  if (!parsed.success || parsed.data.purpose !== 'runtime_validation' || parsed.data.executionPlan !== null) return false;
  const currentContext = modelContextLength(model);
  if (currentContext === null) return false;
  const candidate = parsed.data;
  return candidate.templateReference === templateReference
    && candidate.registryVersion === registryVersion(templateReference)
    && candidate.modelId === model && candidate.contextLength === currentContext
    && candidate.modelMetadataVersion === MODEL_METADATA_VERSION
    && candidate.adapterVersion === CLAUDE_ADAPTER_VERSION && candidate.parserVersion === CLAUDE_PARSER_VERSION
    && (!authority || (candidate.authorization.checkId === authority.checkId
      && candidate.authorization.settingsVersion === authority.settingsVersion
      && candidate.authorization.configurationGeneration === authority.configurationGeneration))
    && JSON.stringify(RuntimeAssetSchema.parse(candidate.asset)) === JSON.stringify(RuntimeAssetSchema.parse(config.asset));
}

export async function ownerRuntimeSetting(tx: Prisma.TransactionClient, userId: string) {
  const preference = await ensureBase(tx, userId);
  return tx.userRuntimeSetting.upsert({ where: { userId_runtimeId: { userId, runtimeId: 'claude' } },
    create: { userId, runtimeId: 'claude', enabled: true, defaultHarnessId: preference.harnessId },
    update: { defaultHarnessId: preference.harnessId } });
}

export async function requirePersonalReady(tx: Prisma.TransactionClient, userId: string,
  templateReference: string, config: PreparationConfig) {
  const setting = await ownerRuntimeSetting(tx, userId);
  if (!setting.enabled || !setting.latestCheckId) throw new RuntimeUnavailable('Проверьте личную среду Claude в настройках');
  const check = await tx.personalRuntimeValidation.findFirst({ where: { id: setting.latestCheckId, userId, runtimeId: 'claude' }, include: { task: true } });
  const fm = await tx.fmSettings.findUnique({ where: { userId } });
  if (!fm) throw new RuntimeUnavailable('Добавьте личный ключ FM');
  if (modelContextLength(fm.model) === null) throw new RuntimeUnavailable('Контекст выбранной модели неизвестен');
  if (!check || check.settingsVersion !== setting.settingsVersion || check.configurationGeneration !== fm.configurationGeneration
    || check.modelId !== fm.model || check.status !== 'succeeded' || !check.checkedAt
    || check.task.userId !== userId || check.task.purpose !== 'runtime_validation' || check.task.status !== 'completed'
    || check.task.cleanupState !== 'confirmed'
    || !runtimeIdentityMatches(check.task.executionSnapshot, fm.model, templateReference, config,
      { checkId: check.id, settingsVersion: check.settingsVersion, configurationGeneration: check.configurationGeneration }))
    throw new RuntimeUnavailable('Последняя личная проверка Claude не соответствует текущей среде');
  return { setting, check, fm };
}

export async function authorizeRuntimeLaunch(db: PrismaClient, fmSettings: FmSettingsService,
  input: SelectedTaskInput, config: PreparationConfig) {
  return db.$transaction(async (tx) => {
    await lockHarnessOwner(tx, input.userId);
    const { setting, check, fm } = await requirePersonalReady(tx, input.userId, input.templateReference, config);
    const contextLength = modelContextLength(fm.model);
    if (!contextLength) throw new RuntimeUnavailable('Контекст выбранной модели неизвестен');
    if (!config.asset || config.asset.selector !== input.templateReference || config.asset.helperSha256 !== helperDigest())
      throw new RuntimeUnavailable('Наблюдаемая сборка среды недоступна');
    let apiKey: string;
    try { apiKey = fmSettings.decrypt(input.userId, fm); }
    catch { throw new RuntimeUnavailable('Ключ FM повреждён или недоступен'); }
    const { task, snapshot: plan } = await createSelectedTaskInTransaction(tx, { ...input, modelId: fm.model, preparationConfig: config });
    const snapshot: ExecutionSnapshot = { schemaVersion: 4, runtimeId: 'claude', purpose: 'user',
      templateReference: input.templateReference, registryVersion: registryVersion(input.templateReference),
      modelId: fm.model, contextLength, modelMetadataVersion: MODEL_METADATA_VERSION,
      adapterVersion: CLAUDE_ADAPTER_VERSION, parserVersion: CLAUDE_PARSER_VERSION,
      asset: config.asset, executionPlan: plan,
      authorization: { checkId: check.id, settingsVersion: setting.settingsVersion,
        configurationGeneration: fm.configurationGeneration } };
    await tx.task.update({ where: { id: task.id }, data: { executionSnapshot: snapshot as Prisma.InputJsonValue } });
    return { task, snapshot, credential: { apiKey, model: fm.model } };
  });
}

export async function startPersonalCheck(db: PrismaClient, fmSettings: FmSettingsService, userId: string,
  expectedSettingsVersion: number, templateReference: string, config: PreparationConfig) {
  return db.$transaction(async (tx) => {
    await lockHarnessOwner(tx, userId);
    const setting = await ownerRuntimeSetting(tx, userId);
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
    const snapshot: ExecutionSnapshot = { schemaVersion: 4, runtimeId: 'claude', purpose: 'runtime_validation',
      templateReference, registryVersion: registryVersion(templateReference), modelId: fm.model,
      contextLength, modelMetadataVersion: MODEL_METADATA_VERSION,
      adapterVersion: CLAUDE_ADAPTER_VERSION, parserVersion: CLAUDE_PARSER_VERSION, asset: config.asset,
      executionPlan: null, nonce,
      authorization: { checkId, settingsVersion: setting.settingsVersion,
        configurationGeneration: fm.configurationGeneration } };
    const text = `Use the Bash tool to write exactly these ASCII bytes to /artifacts/runtime-check.txt, without a trailing newline: ${nonce}. Then reply briefly.`;
    const task = await tx.task.create({ data: { userId, purpose: 'runtime_validation', inputText: text,
      executionMode: 'live', status: 'pending', executionSnapshot: snapshot as Prisma.InputJsonValue,
      lifecycleVersion: 2, cleanupState: 'not_needed', executionDeadlineAt: new Date(Date.now() + 120_000) } });
    await tx.personalRuntimeValidation.create({ data: { id: checkId, userId, runtimeId: 'claude', taskId: task.id,
      settingsVersion: setting.settingsVersion, configurationGeneration: fm.configurationGeneration, modelId: fm.model } });
    await tx.userRuntimeSetting.update({ where: { userId_runtimeId: { userId, runtimeId: 'claude' } }, data: { latestCheckId: checkId } });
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
    const reason = pending || succeeded ? null : check.task.cleanupState === 'failed' ? CLEANUP_FAILED_REASON : 'Проверка Claude не прошла';
    if (status === check.status && reason === check.reason && (pending || check.checkedAt)) return;
    await tx.personalRuntimeValidation.update({ where: { id: checkId }, data: { status, reason,
      checkedAt: pending ? check.checkedAt : check.checkedAt ?? new Date() } });
  });
}

export async function invalidateCurrentCredentialCheck(db: PrismaClient, userId: string,
  authority: { checkId: string; settingsVersion: number; configurationGeneration: string }) {
  await db.$transaction(async (tx) => {
    await lockHarnessOwner(tx, userId);
    const setting = await tx.userRuntimeSetting.findUnique({ where: { userId_runtimeId: { userId, runtimeId: 'claude' } } });
    if (!setting?.enabled || setting.latestCheckId !== authority.checkId || setting.settingsVersion !== authority.settingsVersion) return;
    const fm = await tx.fmSettings.findUnique({ where: { userId } });
    if (fm?.configurationGeneration !== authority.configurationGeneration) return;
    await tx.personalRuntimeValidation.updateMany({ where: { id: authority.checkId, userId, runtimeId: 'claude',
      configurationGeneration: authority.configurationGeneration, settingsVersion: authority.settingsVersion,
      status: 'succeeded' }, data: { status: 'failed', reason: REVOKED_CREDENTIAL_REASON } });
  });
}
