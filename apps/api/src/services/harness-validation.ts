import { randomUUID } from 'node:crypto';
import type { Prisma, PrismaClient } from '@manusru/db';
import type { E2BSandbox, E2BSandboxFactory } from '@manusru/sandbox';
import { helperDigest, runPreparation, runSyntaxCheck, stageSelectedSource, stageCodexSelectedSkill, stageOpenCodeSelectedSkill, stageHermesSelectedSkill, inspectOpenCodeInstructions, isDefinitiveCreateRejection, withinDeadline, ensureWorkspacePaths, guardCodexProfile, guardOpenCodeProfile, guardHermesProfile, verifyHermesPathRestore, observeCodexExecutable, observeOpenCodeExecutable, observeHermesExecutable } from '@manusru/sandbox';
import { modelContextLength, type RuntimeAsset, type TaskInput } from '@manusru/shared';
import { HarnessConflict, HarnessMissing, lockHarnessOwner } from './harness-library.js';
import { currentRecipe, preparationFingerprint } from './harness-preparation-state.js';
import type { PreparationConfig } from './harness-preparation-config.js';
import { decodeSourceBundle } from './harness-archive.js';
import { observeAssetControl, observeGuest, type AssetControl } from './e2b-asset-observer.js';
import { reserveCleanupAttempt } from './cleanup-retry.js';
import { ownerValidationSlotBusy } from './validation-admission.js';
import type { RuntimeConfigs } from './runtime-configs.js';
import type { SupportedRuntimeId } from './runtime-registry.js';

const terminal = ['succeeded', 'failed', 'cancelled', 'timed_out'];
const processId = randomUUID();
const safeReason = (error: unknown) => error instanceof Error ? error.name.slice(0, 80) : 'UnknownError';

export class HarnessValidationService {
  private active = new Map<string, E2BSandbox>();
  private runningIds = new Set<string>();
  private cancellationRequested = new Set<string>();
  private cleaning = new Map<string, Promise<void>>();
  private lateIdentity = new Map<string, { sandboxId: string; cleanupState: 'pending' | 'confirmed' | 'failed' }>();
  constructor(private db: PrismaClient, private factory: E2BSandboxFactory,
    private control: AssetControl | null, private config: PreparationConfig, private templateReference?: string,
    private runtimeConfigs?: RuntimeConfigs) {}

  async admit(userId: string, harnessId: string, revisionId: string, kind: 'syntax' | 'preparation', runtimeId: SupportedRuntimeId = 'claude') {
    await this.flushLateIdentity().catch(() => {});
    const job = await this.db.$transaction(async (tx) => {
      await lockHarnessOwner(tx, userId);
      const harness = await tx.harness.findFirst({ where: { id: harnessId, userId, deletedAt: null } });
      if (!harness) throw new HarnessMissing();
      if (harness.currentRevisionId !== revisionId) throw new HarnessConflict('Ревизия устарела');
      if (await ownerValidationSlotBusy(tx, userId)) throw new HarnessConflict('Сначала завершите очистку текущей проверки');
      const revision = await tx.harnessRevision.findUniqueOrThrow({ where: { id: revisionId }, include: { source: true } });
      const recipe = currentRecipe(revision.recipe);
      if (!recipe) throw new HarnessConflict('Команды подготовки не сохранены');
      const model = await tx.fmSettings.findUnique({ where: { userId }, select: { model: true } });
      if (!model && kind === 'preparation') throw new HarnessConflict('Модель FM не настроена');
      if (kind === 'preparation' && model && modelContextLength(model.model) === null) throw new HarnessConflict('Контекст выбранной модели неизвестен');
      const config = this.runtimeConfigs?.[runtimeId] ?? this.config;
      const asset = config.asset;
      if (!asset || !this.control || (runtimeId === 'claude' && this.templateReference && asset.selector !== this.templateReference)) throw new HarnessConflict(config.reason ?? 'Проверка среды недоступна');
      if (asset.helperSha256 !== helperDigest()) throw new HarnessConflict('Версия helper не совпадает с runtime asset');
      const fingerprint = asset ? preparationFingerprint({ harnessId, recipe, sourceDigest: revision.source?.contentDigest ?? null,
        entries: revision.selectedSourceEntries as string[], asset, modelId: model?.model ?? '', runtimeId }) : 'syntax-only';
      const deadlineAt = new Date(Date.now() + Math.min(recipe.timeoutMs, config.maxMs));
      return tx.harnessValidation.create({ data: { userId, harnessRevisionId: revisionId, kind, fingerprint,
        expectedConfig: { recipe, asset, modelId: model?.model ?? '', runtimeId } as Prisma.InputJsonValue,
        deadlineAt, ownerProcessId: processId, cleanupState: 'not_needed' } });
    });
    this.runningIds.add(job.id);
    void this.run(job.id).catch(async () => { await this.finish(job.id, 'failed').catch(() => {}); }).finally(() => {
      this.runningIds.delete(job.id);
      this.cancellationRequested.delete(job.id);
    });
    return job;
  }

  async get(userId: string, id: string, after = 0) {
    const job = await this.db.harnessValidation.findFirst({ where: { id, userId } });
    if (!job) throw new HarnessMissing();
    if (after <= 0) return job;
    const full = Array.isArray(job.log) ? String(job.log[0] ?? '') : '';
    const bytes = Buffer.from(full);
    return { ...job, log: [bytes.subarray(Math.min(after, bytes.length)).toString('utf8')] };
  }

  async cancel(userId: string, id: string) {
    const job = await this.get(userId, id);
    if (terminal.includes(job.status)) return job;
    if (this.runningIds.has(id)) this.cancellationRequested.add(id);
    await this.db.harnessValidation.updateMany({ where: { id, userId, status: { notIn: terminal } },
      data: { cancelRequestedAt: new Date(), status: 'cancelled', completedAt: new Date() } });
    const sandbox = this.active.get(id);
    if (sandbox) await this.cleanup(id, sandbox);
    return this.get(userId, id);
  }

  private async cancelled(id: string) {
    const job = await this.db.harnessValidation.findUniqueOrThrow({ where: { id } });
    return Boolean(job.cancelRequestedAt) || Date.now() >= job.deadlineAt.getTime();
  }

  private async append(id: string, log: string, step: number, exitCode: number | null, truncated = false) {
    let low = 0, high = log.length;
    while (low < high) {
      const middle = (low + high + 1) >>> 1;
      if (Buffer.byteLength(JSON.stringify([log.slice(0, middle)])) <= 262144 && Buffer.byteLength(log.slice(0, middle)) <= 131072) low = middle;
      else high = middle - 1;
    }
    const trimmed = log.slice(0, low);
    const bytes = Buffer.byteLength(trimmed);
    const updated = await this.db.harnessValidation.updateMany({ where: { id, status: { notIn: terminal },
      exitCode: null, currentStep: { lte: step }, logCursor: { lte: bytes } },
      data: { log: [trimmed], logCursor: bytes, logTruncated: truncated || low < log.length, currentStep: step, exitCode } });
    if (exitCode !== null && !updated.count) {
      await this.db.harnessValidation.updateMany({ where: { id, status: { notIn: terminal }, exitCode: null },
        data: { exitCode, logTruncated: true } });
    }
  }

  private async finish(id: string, status: string) {
    const now = new Date();
    if (status === 'succeeded' || status === 'failed') {
      const result = await this.db.harnessValidation.updateMany({ where: { id, status: { notIn: terminal },
        cancelRequestedAt: null, deadlineAt: { gt: now } }, data: { status, completedAt: now } });
      if (result.count) return;
    }
    const row = await this.db.harnessValidation.findUniqueOrThrow({ where: { id } });
    if (terminal.includes(row.status)) return;
    await this.db.harnessValidation.updateMany({ where: { id, status: { notIn: terminal } },
      data: { status: row.cancelRequestedAt ? 'cancelled' : row.deadlineAt <= now ? 'timed_out' : status,
        completedAt: now } });
  }

  private async cleanup(id: string, sandbox: E2BSandbox) {
    const existing = this.cleaning.get(id);
    if (existing) return existing;
    const work = this.cleanupOnce(id, sandbox);
    this.cleaning.set(id, work);
    try { await work; } finally { this.cleaning.delete(id); }
  }

  private async cleanupOnce(id: string, sandbox: E2BSandbox) {
    if (sandbox.sandboxId) this.lateIdentity.set(id, { sandboxId: sandbox.sandboxId, cleanupState: 'pending' });
    let job: { cleanupState: string; cleanupAttemptCount: number; cleanupNextAttemptAt: Date | null } | undefined;
    try {
      const row = await this.db.harnessValidation.findUniqueOrThrow({ where: { id } });
      job = row;
      if (row.cleanupState === 'confirmed' || row.cleanupState === 'failed') return;
      const reservation = reserveCleanupAttempt(row);
      if (reservation) await this.db.harnessValidation.update({ where: { id }, data: { ...reservation, cleanupState: 'pending' } });
    } catch { /* Database failure must never suppress killing an allocated sandbox. */ }
    let killError: unknown;
    try { await withinDeadline(() => sandbox.kill(), Date.now() + 10000); }
    catch (error) { killError = error; }
    const cleanupState = killError ? 'failed' : 'confirmed';
    if (sandbox.sandboxId) {
      this.lateIdentity.set(id, { sandboxId: sandbox.sandboxId, cleanupState });
      await this.flushKnownIdentity(id);
    }
  }

  private async flushLateIdentity() {
    for (const id of this.lateIdentity.keys()) await this.flushKnownIdentity(id);
  }

  private async flushKnownIdentity(id: string) {
    const known = this.lateIdentity.get(id);
    if (!known) return;
    const updated = await this.db.harnessValidation.updateMany({ where: { id,
      OR: [{ sandboxId: null }, { sandboxId: known.sandboxId }],
      ...(known.cleanupState === 'failed' ? { cleanupState: { not: 'confirmed' } } : {}) },
      data: { sandboxId: known.sandboxId, createOutcome: 'known',
        ...(known.cleanupState === 'pending' ? {} : { cleanupState: known.cleanupState,
          cleanupReason: known.cleanupState === 'confirmed' ? null : 'CleanupFailed',
          cleanupNextAttemptAt: known.cleanupState === 'confirmed' ? null : new Date(Date.now() + 2000),
          cleanupAttemptCount: known.cleanupState === 'confirmed' ? 0 : 1 }) } });
    if (!updated.count) {
      const row = await this.db.harnessValidation.findUnique({ where: { id } });
      if (row?.sandboxId === known.sandboxId && row.cleanupState === 'confirmed') {
        this.lateIdentity.delete(id);
        return;
      }
      throw new Error('Sandbox identity changed before persistence');
    }
    if (known.cleanupState === 'pending') await this.db.harnessValidation.updateMany({ where: { id, cleanupState: 'unknown' }, data: { cleanupState: 'pending' } });
    this.lateIdentity.delete(id);
  }

  private async recordKnownIdentity(id: string, sandboxId: string) {
    this.lateIdentity.set(id, { sandboxId, cleanupState: 'pending' });
    await this.flushKnownIdentity(id);
  }

  private async run(id: string) {
    const job = await this.db.harnessValidation.findUniqueOrThrow({ where: { id } });
    const expected = job.expectedConfig as { recipe: ReturnType<typeof currentRecipe>; asset: RuntimeAsset | null; modelId: string; runtimeId?: SupportedRuntimeId };
    const runtimeId = expected.runtimeId ?? 'claude';
    if (!expected.recipe) return this.finish(id, 'failed');
    const started = await this.db.harnessValidation.updateMany({ where: { id, status: 'queued', cancelRequestedAt: null },
      data: { status: 'running', startedAt: new Date() } });
    if (!started.count) return;
    let sandbox: E2BSandbox | undefined;
    let detached = false;
    try {
      if (!expected.asset || !this.control) throw new Error('Asset unavailable');
      await observeAssetControl(expected.asset, this.control, job.deadlineAt.getTime());
      if (await this.cancelled(id)) { await this.finish(id, 'failed'); return; }
      await this.db.harnessValidation.update({ where: { id }, data: { createOutcome: 'pending', cleanupState: 'unknown' } });
      if (await this.cancelled(id)) {
        await this.db.harnessValidation.update({ where: { id }, data: { createOutcome: 'not_started', cleanupState: 'not_needed' } });
        await this.finish(id, 'failed');
        return;
      }
      const budget = job.deadlineAt.getTime() - Date.now();
      if (budget <= 0) {
        await this.db.harnessValidation.update({ where: { id }, data: { createOutcome: 'not_started', cleanupState: 'not_needed' } });
        await this.finish(id, 'failed');
        return;
      }
      // Only the detached path handles a late result; the normal path records the ID once.
      const creation = this.factory.create(expected.asset.selector, { envs: {}, timeoutMs: Math.max(1000, budget), networkProfile: 'npm-bootstrap-v1' });
      void creation.then(async (created) => {
        if (!detached) return;
        if (created.sandboxId) await this.recordKnownIdentity(id, created.sandboxId).catch(() => {});
        await this.cleanup(id, created).catch(() => {});
      }, async (error) => {
        if (detached && isDefinitiveCreateRejection(error)) await this.db.harnessValidation.updateMany({ where: { id, sandboxId: null, cleanupState: 'unknown' },
          data: { createOutcome: 'not_started', cleanupState: 'not_needed' } });
      }).catch(() => {});
      let createTimer: ReturnType<typeof setTimeout> | undefined;
      try {
        sandbox = await Promise.race([creation, new Promise<never>((_, reject) => {
          createTimer = setTimeout(() => reject(new Error('create timeout')), Math.max(1, job.deadlineAt.getTime() - Date.now()));
        })]);
      } catch (error) {
        detached = true;
        if (isDefinitiveCreateRejection(error)) await this.db.harnessValidation.updateMany({ where: { id, sandboxId: null, cleanupState: 'unknown' },
          data: { createOutcome: 'not_started', cleanupState: 'not_needed' } });
        throw error;
      } finally { if (createTimer) clearTimeout(createTimer); }
      if (!sandbox.sandboxId) throw new Error('Sandbox ID unavailable');
      await this.recordKnownIdentity(id, sandbox.sandboxId);
      this.active.set(id, sandbox);
      if (await this.cancelled(id)) { await this.finish(id, 'failed'); return; }
      await observeGuest(expected.asset, sandbox, this.control, job.deadlineAt.getTime(), runtimeId);
      const trustedCodex = runtimeId === 'codex' && job.kind === 'preparation'
        ? await observeCodexExecutable(sandbox, job.deadlineAt.getTime()) : null;
      const trustedOpenCode = runtimeId === 'opencode' && job.kind === 'preparation'
        ? await observeOpenCodeExecutable(sandbox, job.deadlineAt.getTime()) : null;
      const trustedHermes = runtimeId === 'hermes' && job.kind === 'preparation'
        ? await observeHermesExecutable(sandbox, job.deadlineAt.getTime()) : null;
      if (await this.cancelled(id)) { await this.finish(id, 'failed'); return; }
      if (job.kind === 'syntax') {
        const result = await runSyntaxCheck(sandbox, expected.recipe, job.deadlineAt.getTime(), async () => {
          if (await this.cancelled(id)) throw new Error('Validation cancelled before syntax dispatch');
        }, () => { if (this.cancellationRequested.has(id)) throw new Error('Validation cancelled before syntax dispatch'); });
        await this.append(id, result.log, 0, result.exitCode);
        await this.finish(id, result.exitCode === 0 ? 'succeeded' : 'failed');
        return;
      }
      await ensureWorkspacePaths(sandbox, job.deadlineAt.getTime());
      if (await this.cancelled(id)) { await this.finish(id, 'failed'); return; }
      const revision = await this.db.harnessRevision.findUniqueOrThrow({ where: { id: job.harnessRevisionId }, include: { source: true } });
      let selectedSource: TaskInput['harnessSource'];
      if (revision.source) {
        if (revision.source.userId !== job.userId) throw new Error('Source owner mismatch');
        const inspected = decodeSourceBundle(Buffer.from(revision.source.bundle), revision.source.contentDigest);
        const entries = revision.selectedSourceEntries as string[];
        if (entries.some((entry) => !inspected.files.some((file) => file.path === entry))) throw new Error('Selected source changed');
        selectedSource = { revisionId: revision.id, entries, files: inspected.files };
        await stageSelectedSource(sandbox, selectedSource, job.deadlineAt.getTime());
      }
      if (await this.cancelled(id)) { await this.finish(id, 'failed'); return; }
      const result = await runPreparation(sandbox, expected.recipe, expected.modelId, job.deadlineAt.getTime(),
        (step, log) => this.append(id, log, step, null), async () => {
          if (await this.cancelled(id)) throw new Error('Validation cancelled before preparation dispatch');
        }, () => { if (this.cancellationRequested.has(id)) throw new Error('Validation cancelled before preparation dispatch'); }, runtimeId === 'codex' ? 'codex' : runtimeId === 'opencode' ? 'opencode' : runtimeId === 'hermes' ? 'hermes' : 'claude-code');
      if (runtimeId === 'codex' && result.exitCode === 0) {
        const selectedCodex = await observeCodexExecutable(sandbox, job.deadlineAt.getTime(), result);
        if (!trustedCodex || selectedCodex.path !== trustedCodex.path || selectedCodex.sha256 !== trustedCodex.sha256)
          throw new Error('Recipe PATH selects an untrusted Codex executable');
        await guardCodexProfile(sandbox, result.cwd ?? '/workspace', expected.modelId,
          modelContextLength(expected.modelId) ?? 0, job.deadlineAt.getTime());
        await stageCodexSelectedSkill(sandbox, selectedSource, result.cwd ?? '/workspace', job.deadlineAt.getTime());
      }
      if (runtimeId === 'opencode' && result.exitCode === 0) {
        const selected = await observeOpenCodeExecutable(sandbox, job.deadlineAt.getTime(), result);
        if (!trustedOpenCode || selected.path !== trustedOpenCode.path || selected.sha256 !== trustedOpenCode.sha256)
          throw new Error('Recipe PATH selects an untrusted OpenCode executable');
        await stageOpenCodeSelectedSkill(sandbox, selectedSource, result.cwd ?? '/workspace', job.deadlineAt.getTime());
        await inspectOpenCodeInstructions(sandbox, result.cwd ?? '/workspace', job.deadlineAt.getTime());
        await guardOpenCodeProfile(sandbox, result.cwd ?? '/workspace', expected.modelId, job.deadlineAt.getTime());
      }
      if (runtimeId === 'hermes' && result.exitCode === 0) {
        const selected = await observeHermesExecutable(sandbox, job.deadlineAt.getTime(), result);
        if (!trustedHermes || selected.path !== trustedHermes.path || selected.sha256 !== trustedHermes.sha256)
          throw new Error('Recipe PATH selects an untrusted Hermes executable');
        await stageHermesSelectedSkill(sandbox, selectedSource, job.deadlineAt.getTime());
        await guardHermesProfile(sandbox, result.cwd ?? '/workspace', expected.modelId,
          modelContextLength(expected.modelId) ?? 0, job.deadlineAt.getTime(), result.env);
        await verifyHermesPathRestore(sandbox, result.env?.PATH, expected.modelId,
          modelContextLength(expected.modelId) ?? 0, result.cwd ?? '/workspace', job.deadlineAt.getTime());
      }
      await this.append(id, result.log, result.step, result.exitCode, result.truncated);
      await this.finish(id, result.exitCode === 0 ? 'succeeded' : 'failed');
    } catch (error) {
      if (!sandbox) detached = true;
      await this.finish(id, 'failed');
      await this.db.harnessValidation.update({ where: { id }, data: { cleanupReason: safeReason(error) } });
    } finally {
      this.active.delete(id);
      if (sandbox) await this.cleanup(id, sandbox);
    }
  }

  async retryCleanup(userId: string, id: string) {
    const sandboxId = await this.db.$transaction(async (tx) => {
      await lockHarnessOwner(tx, userId);
      const job = await tx.harnessValidation.findFirst({ where: { id, userId } });
      if (!job) throw new HarnessMissing();
      if (!terminal.includes(job.status) || job.cleanupState !== 'failed' || !job.sandboxId || !this.factory.killById) throw new HarnessConflict('Очистка пока недоступна');
      const reservation = reserveCleanupAttempt(job);
      if (!reservation) throw new HarnessConflict('Повтор очистки пока недоступен');
      const claimed = await tx.harnessValidation.updateMany({ where: { id, cleanupState: 'failed', cleanupAttemptCount: job.cleanupAttemptCount,
        cleanupNextAttemptAt: job.cleanupNextAttemptAt }, data: { ...reservation, cleanupState: 'pending' } });
      if (!claimed.count) throw new HarnessConflict('Состояние очистки изменилось');
      return job.sandboxId;
    });
    try {
      await withinDeadline(() => this.factory.killById!(sandboxId), Date.now() + 10000);
      await this.db.harnessValidation.update({ where: { id }, data: { cleanupState: 'confirmed', cleanupReason: null,
        cleanupAttemptCount: 0, cleanupNextAttemptAt: null } });
    } catch (error) {
      await this.db.harnessValidation.update({ where: { id }, data: { cleanupState: 'failed', cleanupReason: safeReason(error) } });
    }
    return this.get(userId, id);
  }

  async reconcile() {
    await this.flushLateIdentity().catch(() => {});
    let cursor: string | undefined;
    while (true) {
      const rows = await this.db.harnessValidation.findMany({ where: { OR: [
        { status: { notIn: terminal } }, { cleanupState: { in: ['pending', 'failed', 'unknown'] } },
      ] }, orderBy: { id: 'asc' }, take: 100, ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}) });
      if (!rows.length) break;
      cursor = rows.at(-1)!.id;
      for (const row of rows) {
      if (row.ownerProcessId === processId && this.runningIds.has(row.id)) continue;
      if (!terminal.includes(row.status)) await this.finish(row.id, 'failed');
      if (row.sandboxId && this.factory.killById) {
        const reservation = reserveCleanupAttempt(row);
        if (!reservation) continue;
        const claimed = await this.db.harnessValidation.updateMany({ where: { id: row.id, cleanupState: row.cleanupState,
          cleanupAttemptCount: row.cleanupAttemptCount, cleanupNextAttemptAt: row.cleanupNextAttemptAt },
          data: { ...reservation, cleanupState: 'pending' } });
        if (!claimed.count) continue;
        try { await withinDeadline(() => this.factory.killById!(row.sandboxId!), Date.now() + 10000); await this.db.harnessValidation.update({ where: { id: row.id }, data: { cleanupState: 'confirmed', cleanupAttemptedAt: new Date(), cleanupAttemptCount: 0, cleanupNextAttemptAt: null } }); }
        catch (error) { await this.db.harnessValidation.update({ where: { id: row.id }, data: { cleanupState: 'failed', cleanupReason: safeReason(error), cleanupAttemptedAt: new Date() } }); }
      }
      }
    }
  }
}
