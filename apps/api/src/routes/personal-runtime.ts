import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { modelContextLength } from '@manusru/shared';
import type { PrismaClient } from '@manusru/db';
import { helperDigest, type SandboxManager } from '@manusru/sandbox';
import type { TaskRepository } from '../services/task-repository.js';
import type { WsManager } from '../services/ws-manager.js';
import type { FmSettingsService } from '../services/fm-settings.js';
import type { PreparationConfig } from '../services/harness-preparation-config.js';
import { executeTask } from '../services/execute-task.js';
import { HarnessConflict, lockHarnessOwner } from '../services/harness-library.js';
import { ownerRuntimeSetting, RuntimeUnavailable, runtimeIdentityMatches, settlePersonalCheck, startPersonalCheck } from '../services/runtime-admission.js';
import type { RuntimeConfigs } from '../services/runtime-configs.js';
import type { SupportedRuntimeId } from '../services/runtime-registry.js';
import { getWebAvailability, type loadWebCapabilityPolicy } from '../services/web-policy.js';

const runtimeId = z.object({ runtimeId: z.enum(['claude', 'codex', 'opencode']) });
const checkId = z.object({ id: z.string().uuid() });

export function personalRuntimeAssetAvailability(liveAvailable: boolean, config: PreparationConfig, templateReference: string,
  runtimeId: SupportedRuntimeId = 'claude') {
  const available = Boolean(liveAvailable && config.asset && config.asset.selector === templateReference
    && config.asset.helperSha256 === helperDigest());
  return { available, reason: available ? null : !liveAvailable ? 'Реальная среда E2B недоступна'
    : config.reason ?? `Наблюдаемая сборка ${runtimeId === 'claude' ? 'Claude' : runtimeId === 'codex' ? 'Codex' : 'OpenCode'} недоступна` };
}

export async function personalRuntimeRoutes(app: FastifyInstance, opts: {
  db: PrismaClient; fmSettings: FmSettingsService; taskRepository: TaskRepository;
  sandboxManager: SandboxManager; wsManager: WsManager; preparationConfig: PreparationConfig;
  runtimeConfigs?: RuntimeConfigs; templateReference: string; liveAvailable: boolean;
  webPolicy?: ReturnType<typeof loadWebCapabilityPolicy>;
}) {
  const configOf = (id: SupportedRuntimeId) => opts.runtimeConfigs?.[id] ?? (id === 'claude' ? opts.preparationConfig : { asset: null, maxMs: 900000, reason: `${id === 'codex' ? 'Codex' : 'OpenCode'} asset не настроен` });
  const referenceOf = (id: SupportedRuntimeId) => configOf(id).asset?.selector ?? opts.templateReference;
  const availability = (id: SupportedRuntimeId) => personalRuntimeAssetAvailability(opts.liveAvailable, configOf(id), referenceOf(id), id);
  const owned = async (userId: string, id: string) => opts.db.personalRuntimeValidation.findFirst({
    where: { id, userId }, include: { task: true } });
  const dto = (setting: { enabled: boolean; settingsVersion: number; latestCheckId: string | null; defaultHarnessId: string | null },
    check: Awaited<ReturnType<typeof owned>>, current: boolean, hasFm: boolean, unavailableReason: string | null, id: SupportedRuntimeId) => ({ runtimeId: id, enabled: setting.enabled,
      settingsVersion: setting.settingsVersion, latestCheck: check ? { id: check.id, status: check.status,
        reason: check.reason, checkedAt: check.checkedAt?.toISOString() ?? null,
        cleanupState: check.task.cleanupState, cancellable: ['pending', 'creating_sandbox', 'executing'].includes(check.task.status) } : null,
      ready: availability(id).available && setting.enabled && current && Boolean(check?.status === 'succeeded' && check.checkedAt
        && check.task.purpose === 'runtime_validation' && check.task.status === 'completed' && check.task.cleanupState === 'confirmed'),
      defaultHarnessId: setting.defaultHarnessId, available: availability(id).available && hasFm && !unavailableReason,
      reason: !setting.enabled ? 'Среда отключена' : !hasFm ? 'Добавьте личный ключ FM' : unavailableReason ?? (!availability(id).available ? availability(id).reason : !current ? 'Запустите личную проверку после изменения FM или среды' :
        check?.status === 'pending' ? 'Проверка выполняется' :
          check?.status !== 'succeeded' ? check?.reason ?? `Запустите личную проверку ${id}` : null) });
  const status = async (userId: string, id: SupportedRuntimeId = 'claude') => {
    const setting = await opts.db.$transaction((tx) => ownerRuntimeSetting(tx, userId, id));
    if (setting.latestCheckId) await settlePersonalCheck(opts.db, userId, setting.latestCheckId);
    const check = setting.latestCheckId ? await owned(userId, setting.latestCheckId) : null;
    const fm = await opts.db.fmSettings.findUnique({ where: { userId }, select: { model: true, configurationGeneration: true } });
    const state = dto(setting, check, Boolean(check && check.task.userId === userId && fm && modelContextLength(fm.model) !== null && check.settingsVersion === setting.settingsVersion
      && check.configurationGeneration === fm.configurationGeneration && check.modelId === fm.model
      && check.runtimeId === id && runtimeIdentityMatches(check.task.executionSnapshot, fm.model, referenceOf(id), configOf(id),
        { checkId: check.id, settingsVersion: check.settingsVersion, configurationGeneration: check.configurationGeneration }, id)),
      Boolean(fm), fm && modelContextLength(fm.model) === null ? 'Контекст выбранной модели неизвестен' : null, id);
    return { ...state, web: await getWebAvailability(opts.db, id, opts.webPolicy) };
  };
  app.get('/runtime-settings', { preHandler: [app.authenticate] }, async (req) => ({ runtimes: [await status(req.user!.id), await status(req.user!.id, 'codex'),
    await status(req.user!.id, 'opencode'), { runtimeId: 'hermes', enabled: false, available: false, ready: false, reason: 'Ожидает следующего этапа' }] }));
  app.patch('/runtime-settings/:runtimeId', { preHandler: [app.authenticate] }, async (req, reply) => {
    const params = runtimeId.safeParse(req.params);
    const body = z.object({ enabled: z.boolean(), expectedSettingsVersion: z.number().int().positive() }).strict().safeParse(req.body);
    if (!params.success || !body.success) return reply.status(400).send({ error: 'VALIDATION_ERROR' });
    try {
      await opts.db.$transaction(async (tx) => {
        await lockHarnessOwner(tx, req.user!.id);
        const setting = await ownerRuntimeSetting(tx, req.user!.id, params.data.runtimeId);
        if (setting.settingsVersion !== body.data.expectedSettingsVersion) throw new HarnessConflict('Настройки среды изменились');
        if (setting.enabled !== body.data.enabled) await tx.userRuntimeSetting.update({
          where: { userId_runtimeId: { userId: req.user!.id, runtimeId: params.data.runtimeId } },
          data: { enabled: body.data.enabled, settingsVersion: { increment: 1 }, latestCheckId: null } });
      });
      return status(req.user!.id, params.data.runtimeId);
    } catch (error) {
      if (error instanceof HarnessConflict) return reply.status(409).send({ error: 'SETTINGS_STALE', message: error.message });
      throw error;
    }
  });
  app.post('/runtime-validations', { preHandler: [app.authenticate] }, async (req, reply) => {
    const body = z.object({ runtimeId: z.enum(['claude', 'codex', 'opencode']), expectedSettingsVersion: z.number().int().positive() }).strict().safeParse(req.body);
    if (!body.success) return reply.status(400).send({ error: 'VALIDATION_ERROR' });
    if (!availability(body.data.runtimeId).available) return reply.status(409).send({ error: 'RUNTIME_UNAVAILABLE', message: availability(body.data.runtimeId).reason });
    try {
      const check = await startPersonalCheck(opts.db, opts.fmSettings, req.user!.id, body.data.expectedSettingsVersion,
        referenceOf(body.data.runtimeId), configOf(body.data.runtimeId), body.data.runtimeId);
      setImmediate(() => { void executeTask(check.task.id, check.task.inputText, null, opts.sandboxManager,
        opts.taskRepository, opts.wsManager, app.log, check.credential, check.snapshot)
        .finally(() => settlePersonalCheck(opts.db, req.user!.id, check.checkId))
        .catch((error) => app.log.error({ err: error, checkId: check.checkId }, 'Personal runtime check failed')); });
      return reply.status(202).send({ id: check.checkId, status: 'pending' });
    } catch (error) {
      if (error instanceof HarnessConflict || error instanceof RuntimeUnavailable) return reply.status(409).send({ error: 'RUNTIME_UNAVAILABLE', message: error.message });
      throw error;
    }
  });
  app.get('/runtime-validations/:id', { preHandler: [app.authenticate] }, async (req, reply) => {
    const params = checkId.safeParse(req.params);
    if (!params.success) return reply.status(400).send({ error: 'VALIDATION_ERROR' });
    const check = await owned(req.user!.id, params.data.id);
    if (!check) return reply.status(404).send({ error: 'NOT_FOUND' });
    await settlePersonalCheck(opts.db, req.user!.id, params.data.id);
    const current = await owned(req.user!.id, params.data.id);
    const setting = await opts.db.userRuntimeSetting.findUnique({ where: { userId_runtimeId: { userId: req.user!.id, runtimeId: check.runtimeId } } });
    return reply.send({ id: check.id, status: current?.status ?? check.status,
      reason: current ? current.reason : check.reason, checkedAt: (current?.checkedAt ?? check.checkedAt)?.toISOString() ?? null,
      cleanupState: current?.task.cleanupState ?? check.task.cleanupState,
      latest: setting?.latestCheckId === check.id });
  });
  app.post('/runtime-validations/:id/cancel', { preHandler: [app.authenticate] }, async (req, reply) => {
    const params = checkId.safeParse(req.params);
    if (!params.success) return reply.status(400).send({ error: 'VALIDATION_ERROR' });
    const check = await owned(req.user!.id, params.data.id);
    if (!check) return reply.status(404).send({ error: 'NOT_FOUND' });
    if (!['pending', 'creating_sandbox', 'executing'].includes(check.task.status)) return reply.status(409).send({ error: 'CHECK_NOT_RUNNING' });
    const pending = check.task.status === 'pending' ? await opts.db.task.updateMany({ where: { id: check.taskId, status: 'pending' },
      data: { status: 'interrupted', cancelRequestedAt: new Date(), completedAt: new Date() } }) : null;
    if (!pending?.count) {
      const changed = await opts.taskRepository.updateStatus(check.taskId, 'interrupted');
      if (changed) await opts.sandboxManager.interrupt(check.taskId);
    }
    await settlePersonalCheck(opts.db, req.user!.id, check.id);
    return status(req.user!.id, check.runtimeId as SupportedRuntimeId);
  });
  app.post('/runtime-validations/:id/cleanup', { preHandler: [app.authenticate] }, async (req, reply) => {
    const params = checkId.safeParse(req.params);
    if (!params.success) return reply.status(400).send({ error: 'VALIDATION_ERROR' });
    const check = await owned(req.user!.id, params.data.id);
    if (!check) return reply.status(404).send({ error: 'NOT_FOUND' });
    const sandboxId = await opts.taskRepository.beginCleanupRetry(check.taskId, req.user!.id);
    if (!sandboxId) return reply.status(409).send({ error: 'CLEANUP_NOT_RETRYABLE' });
    let failed = false;
    try { await opts.sandboxManager.killById(sandboxId); } catch { failed = true; }
    await opts.taskRepository.lifecycleCleanup(check.taskId, failed ? 'failed' : 'confirmed');
    await settlePersonalCheck(opts.db, req.user!.id, check.id);
    return status(req.user!.id, check.runtimeId as SupportedRuntimeId);
  });
}
