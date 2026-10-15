import { createHash } from 'node:crypto';
import { HarnessRecipeSchema, modelContextLength, type HarnessRecipe } from '@manusru/shared';
import type { Prisma, PrismaClient } from '@manusru/db';
import { loadPreparationConfig, type PreparationConfig } from './harness-preparation-config.js';
import { preparationFingerprint, currentRecipe } from './harness-preparation-state.js';
import { helperDigest } from '@manusru/sandbox';
import { requirePersonalReady } from './runtime-admission.js';
import type { RuntimeConfigs } from './runtime-configs.js';
import type { SupportedRuntimeId } from './runtime-registry.js';

export class HarnessConflict extends Error {}
export class HarnessMissing extends Error {}
export const instructionDigest = (text: string) => createHash('sha256').update(text).digest('hex');

export async function lockHarnessOwner(tx: Prisma.TransactionClient, userId: string) {
  await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId}::uuid FOR UPDATE`;
}

export async function ensureBase(tx: Prisma.TransactionClient, userId: string) {
  await lockHarnessOwner(tx, userId);
  const existing = await tx.runtimePreference.findUnique({ where: { userId } });
  if (existing) return existing;
  const harness = await tx.harness.create({ data: { userId, name: 'Базовый', currentRevisionId: null } });
  const revision = await tx.harnessRevision.create({ data: { harnessId: harness.id, instructions: '', digest: instructionDigest('') } });
  await tx.harness.update({ where: { id: harness.id }, data: { currentRevisionId: revision.id } });
  return tx.runtimePreference.create({ data: { userId, harnessId: harness.id } });
}

export class HarnessLibrary {
  constructor(private readonly db: PrismaClient, private readonly templateReference?: string, private readonly preparationRuntimeAvailable = true,
    private readonly preparationConfig?: PreparationConfig, private readonly runtimeConfigs?: RuntimeConfigs) {}

  codexAvailable() { return Boolean(this.runtimeConfigs?.codex.asset); }
  opencodeAvailable() { return Boolean(this.runtimeConfigs?.opencode.asset); }
  hermesAvailable() { return Boolean(this.runtimeConfigs?.hermes.asset); }

  async list(userId: string) {
    return this.db.$transaction(async (tx) => {
      const preference = await ensureBase(tx, userId);
      const harnesses = await tx.harness.findMany({ where: { userId, deletedAt: null }, orderBy: { createdAt: 'asc' }, include: { revisions: { include: { source: { select: { sourceKind: true, sourceRef: true, resolvedCommit: true, contentDigest: true, manifest: true } } } } } });
      const config = this.preparationConfig ?? loadPreparationConfig();
      const model = await tx.fmSettings.findUnique({ where: { userId }, select: { model: true } });
      const metadataReason = model && modelContextLength(model.model) === null ? 'Контекст выбранной модели неизвестен' : null;
      const validations = await tx.harnessValidation.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 100, include: { revision: { select: { harnessId: true } } } });
      const unresolved = await tx.harnessValidation.findMany({ where: { userId, OR: [
        { status: { notIn: ['succeeded', 'failed', 'cancelled', 'timed_out'] } },
        { cleanupState: { in: ['pending', 'failed', 'unknown'] } },
      ] }, orderBy: { createdAt: 'desc' }, include: { revision: { select: { harnessId: true } } } });
      const active = [...unresolved, ...validations.filter((item) => !unresolved.some((pending) => pending.id === item.id))];
      const fingerprints = harnesses.flatMap((h) => {
        const revision = h.revisions.find((r) => r.id === h.currentRevisionId);
        const recipe = revision && currentRecipe(revision.recipe);
        if (!this.preparationRuntimeAvailable || !revision || !recipe || !model || metadataReason) return [];
        return (['claude', 'codex', 'opencode', 'hermes'] as const).flatMap((id) => {
          const selected = id === 'claude' ? config : this.runtimeConfigs?.[id];
          return selected?.asset && selected.asset.helperSha256 === helperDigest() && (id !== 'claude' || !this.templateReference || selected.asset.selector === this.templateReference)
            ? [preparationFingerprint({ harnessId: h.id, recipe, sourceDigest: revision.source?.contentDigest ?? null,
              entries: revision.selectedSourceEntries as string[], asset: selected.asset, modelId: model.model, runtimeId: id })] : [];
        });
      });
      const checks = fingerprints.length ? await tx.harnessValidation.findMany({ where: { userId,
        fingerprint: { in: fingerprints }, kind: 'preparation' }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        select: { fingerprint: true, status: true, cleanupState: true } }) : [];
      const latestByFingerprint = new Map<string, (typeof checks)[number]>();
      for (const check of checks) if (!latestByFingerprint.has(check.fingerprint)) latestByFingerprint.set(check.fingerprint, check);
      const eligibleFingerprints = new Set([...latestByFingerprint.values()]
        .filter((check) => check.status === 'succeeded' && check.cleanupState === 'confirmed').map((check) => check.fingerprint));
      return { preference, preparationConfigured: Boolean(this.preparationRuntimeAvailable && config.asset && config.asset.helperSha256 === helperDigest() && (!this.templateReference || config.asset.selector === this.templateReference)), preparationReason: metadataReason ?? (!this.preparationRuntimeAvailable ? 'Реальная среда E2B недоступна' : config.reason ?? (config.asset?.helperSha256 !== helperDigest() ? 'Версия helper не совпадает с операторским asset' : config.asset && this.templateReference && config.asset.selector !== this.templateReference ? 'Версия среды не совпадает с операторским asset' : null)),
        harnesses: harnesses.map(({ revisions, ...h }) => {
          const currentRevision = revisions.find((r) => r.id === h.currentRevisionId)!;
          const recipe = currentRecipe(currentRevision.recipe);
          const fingerprint = this.preparationRuntimeAvailable && recipe && config.asset && model && !metadataReason && config.asset.helperSha256 === helperDigest() && (!this.templateReference || config.asset.selector === this.templateReference)
            ? preparationFingerprint({ harnessId: h.id, recipe, sourceDigest: currentRevision.source?.contentDigest ?? null,
              entries: currentRevision.selectedSourceEntries as string[], asset: config.asset, modelId: model.model }) : null;
          const checked = fingerprint ? eligibleFingerprints.has(fingerprint) : false;
          const codexAsset = this.runtimeConfigs?.codex.asset;
          const codexFingerprint = this.preparationRuntimeAvailable && recipe && codexAsset && model && !metadataReason && codexAsset.helperSha256 === helperDigest()
            ? preparationFingerprint({ harnessId: h.id, recipe, sourceDigest: currentRevision.source?.contentDigest ?? null,
              entries: currentRevision.selectedSourceEntries as string[], asset: codexAsset, modelId: model.model, runtimeId: 'codex' }) : null;
          const opencodeAsset = this.runtimeConfigs?.opencode.asset;
          const opencodeFingerprint = this.preparationRuntimeAvailable && recipe && opencodeAsset && model && !metadataReason && opencodeAsset.helperSha256 === helperDigest()
            ? preparationFingerprint({ harnessId: h.id, recipe, sourceDigest: currentRevision.source?.contentDigest ?? null,
              entries: currentRevision.selectedSourceEntries as string[], asset: opencodeAsset, modelId: model.model, runtimeId: 'opencode' }) : null;
          const hermesAsset = this.runtimeConfigs?.hermes.asset;
          const hermesFingerprint = this.preparationRuntimeAvailable && recipe && hermesAsset && model && !metadataReason && hermesAsset.helperSha256 === helperDigest()
            ? preparationFingerprint({ harnessId: h.id, recipe, sourceDigest: currentRevision.source?.contentDigest ?? null,
              entries: currentRevision.selectedSourceEntries as string[], asset: hermesAsset, modelId: model.model, runtimeId: 'hermes' }) : null;
          const forRuntime = (runtimeId: SupportedRuntimeId, activeFingerprint: string | null) => active.find((v) => {
            const expected = v.expectedConfig as { runtimeId?: unknown } | null;
            return (expected?.runtimeId ?? 'claude') === runtimeId && v.revision.harnessId === h.id
              && (!['succeeded', 'failed', 'cancelled', 'timed_out'].includes(v.status) || ['pending', 'failed', 'unknown'].includes(v.cleanupState));
          }) ?? validations.find((v) => {
            const expected = v.expectedConfig as { runtimeId?: unknown } | null;
            if ((expected?.runtimeId ?? 'claude') !== runtimeId || v.harnessRevisionId !== currentRevision.id) return false;
            return v.kind === 'syntax' || (activeFingerprint !== null && v.fingerprint === activeFingerprint);
          }) ?? null;
          const recent = forRuntime('claude', fingerprint);
          const codexValidation = forRuntime('codex', codexFingerprint);
          const opencodeValidation = forRuntime('opencode', opencodeFingerprint);
          const hermesValidation = forRuntime('hermes', hermesFingerprint);
          return { ...h, currentRevision, hermesPreparation: { fingerprint: hermesFingerprint, eligible: hermesFingerprint ? eligibleFingerprints.has(hermesFingerprint) : false,
            validation: hermesValidation ? { id: hermesValidation.id, status: hermesValidation.status, cleanupState: hermesValidation.cleanupState } : null }, opencodePreparation: { fingerprint: opencodeFingerprint, eligible: opencodeFingerprint ? eligibleFingerprints.has(opencodeFingerprint) : false,
            validation: opencodeValidation ? { id: opencodeValidation.id, status: opencodeValidation.status, cleanupState: opencodeValidation.cleanupState } : null }, codexPreparation: { fingerprint: codexFingerprint, eligible: codexFingerprint ? eligibleFingerprints.has(codexFingerprint) : false,
            validation: codexValidation ? { id: codexValidation.id, status: codexValidation.status, cleanupState: codexValidation.cleanupState } : null }, preparation: { fingerprint, eligible: checked,
            validation: recent ? { id: recent.id, status: recent.status, cleanupState: recent.cleanupState } : null } };
        }) };

    });
  }

  async create(userId: string, name: string, instructions: string) {
    return this.db.$transaction(async (tx) => {
      await ensureBase(tx, userId);
      const harness = await tx.harness.create({ data: { userId, name, currentRevisionId: null } });
      const revision = await tx.harnessRevision.create({ data: { harnessId: harness.id, instructions, digest: instructionDigest(instructions) } });
      return tx.harness.update({ where: { id: harness.id }, data: { currentRevisionId: revision.id } });
    });
  }

  async edit(userId: string, id: string, expectedRevisionId: string, expectedName: string, name: string, instructions: string) {
    return this.db.$transaction(async (tx) => {
      await lockHarnessOwner(tx, userId);
      const harness = await tx.harness.findFirst({ where: { id, userId, deletedAt: null } });
      if (!harness) throw new HarnessMissing();
      if (harness.currentRevisionId !== expectedRevisionId) throw new HarnessConflict('Ревизия устарела');
      if (harness.name !== expectedName) throw new HarnessConflict('Название изменилось');
      const current = await tx.harnessRevision.findUniqueOrThrow({ where: { id: expectedRevisionId } });
      if (current.instructions === instructions) {
        return harness.name === name ? harness : tx.harness.update({ where: { id }, data: { name } });
      }
      const revision = await tx.harnessRevision.create({ data: { harnessId: id, instructions, digest: instructionDigest(instructions), sourceId: current.sourceId, selectedSourceEntries: current.selectedSourceEntries as Prisma.InputJsonValue, recipe: current.recipe as Prisma.InputJsonValue ?? undefined } });
      return tx.harness.update({ where: { id }, data: { name, currentRevisionId: revision.id } });
    });
  }

  async saveRecipe(userId: string, id: string, expectedRevisionId: string, expectedName: string, recipe: HarnessRecipe | null) {
    const parsed = recipe === null ? null : HarnessRecipeSchema.parse(recipe);
    return this.db.$transaction(async (tx) => {
      await lockHarnessOwner(tx, userId);
      const harness = await tx.harness.findFirst({ where: { id, userId, deletedAt: null } });
      if (!harness) throw new HarnessMissing();
      if (harness.currentRevisionId !== expectedRevisionId || harness.name !== expectedName) throw new HarnessConflict('Ревизия устарела');
      const current = await tx.harnessRevision.findUniqueOrThrow({ where: { id: expectedRevisionId }, include: { source: true } });
      const preference = await tx.runtimePreference.findUnique({ where: { userId } });
      const runtimeDefaults = await tx.userRuntimeSetting.findMany({ where: { userId, defaultHarnessId: id }, select: { runtimeId: true } });
      const isDefault = preference?.harnessId === id || runtimeDefaults.length > 0;
      const requiresPreparation = current.source && (current.source.manifest as { eligibility?: string }).eligibility !== 'passive';
      if (isDefault && (parsed || requiresPreparation)) throw new HarnessConflict('Сначала выберите другой набор по умолчанию');
      const revision = await tx.harnessRevision.create({ data: { harnessId: id, instructions: current.instructions,
        digest: current.digest, sourceId: current.sourceId,
        selectedSourceEntries: current.selectedSourceEntries as Prisma.InputJsonValue,
        recipe: parsed as Prisma.InputJsonValue ?? undefined } });
      await tx.harness.update({ where: { id }, data: { currentRevisionId: revision.id } });
      return revision;
    });
  }

  async remove(userId: string, id: string, expectedRevisionId: string, expectedName: string) {
    return this.db.$transaction(async (tx) => {
      const preference = await ensureBase(tx, userId);
      const harness = await tx.harness.findFirst({ where: { id, userId, deletedAt: null } });
      if (!harness) throw new HarnessMissing();
      if (harness.currentRevisionId !== expectedRevisionId) throw new HarnessConflict('Ревизия устарела');
      if (harness.name !== expectedName) throw new HarnessConflict('Название изменилось');
      if (preference.harnessId === id) throw new HarnessConflict('Сначала выберите другой harness по умолчанию');
      const runtimeDefault = await tx.userRuntimeSetting.findFirst({ where: { userId, defaultHarnessId: id }, select: { runtimeId: true } });
      if (runtimeDefault) throw new HarnessConflict('Сначала выберите другой harness по умолчанию');
      const outstanding = await tx.harnessValidation.findFirst({ where: { userId, revision: { harnessId: id }, OR: [
        { status: { notIn: ['succeeded', 'failed', 'cancelled', 'timed_out'] } },
        { cleanupState: { in: ['pending', 'failed', 'unknown'] } },
      ] } });
      if (outstanding) throw new HarnessConflict('Сначала завершите проверку и очистку среды');
      await tx.harness.update({ where: { id }, data: { deletedAt: new Date() } });
    });
  }

  async setDefault(userId: string, harnessId: string | null, expectedVersion: number, runtimeId: SupportedRuntimeId = 'claude', makeGlobal = true) {
    return this.db.$transaction(async (tx) => {
      const preference = await ensureBase(tx, userId);
      if (preference.version !== expectedVersion) throw new HarnessConflict('Настройки изменились');
      const setting = await tx.userRuntimeSetting.findUnique({ where: { userId_runtimeId: { userId, runtimeId } } });
      const chosenHarnessId = harnessId ?? (makeGlobal ? setting?.defaultHarnessId : null);
      if (!chosenHarnessId) throw new HarnessConflict('Выберите harness для среды');
      const harness = await tx.harness.findFirst({ where: { id: chosenHarnessId, userId, deletedAt: null } });
      if (!harness) throw new HarnessConflict('Harness недоступен');
      const revision = await tx.harnessRevision.findUniqueOrThrow({ where: { id: harness.currentRevisionId! }, include: { source: true } });
      if (revision.recipe) {
        const config = this.runtimeConfigs?.[runtimeId] ?? this.preparationConfig ?? loadPreparationConfig();
        const model = await tx.fmSettings.findUnique({ where: { userId }, select: { model: true } });
        const recipe = currentRecipe(revision.recipe);
        if (model && modelContextLength(model.model) === null) throw new HarnessConflict('Контекст выбранной модели неизвестен');
        if (!this.preparationRuntimeAvailable || !config.asset || !model || !recipe || config.asset.helperSha256 !== helperDigest() || (runtimeId === 'claude' && this.templateReference && config.asset.selector !== this.templateReference)) throw new HarnessConflict('Подготовка среды недоступна');
        const fingerprint = preparationFingerprint({ harnessId: harness.id, recipe, sourceDigest: revision.source?.contentDigest ?? null,
          entries: revision.selectedSourceEntries as string[], asset: config.asset, modelId: model.model, runtimeId });
        const latest = await tx.harnessValidation.findFirst({ where: { userId, fingerprint, kind: 'preparation' },
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }] });
        if (latest?.status !== 'succeeded' || latest.cleanupState !== 'confirmed') throw new HarnessConflict('Сначала проверьте команды подготовки');
      } else if (revision.source && (revision.source.manifest as { eligibility?: string }).eligibility !== 'passive') throw new HarnessConflict('Источник требует подготовки');
      const runtimeConfig = this.runtimeConfigs?.[runtimeId] ?? this.preparationConfig ?? loadPreparationConfig();
      await requirePersonalReady(tx, userId, runtimeConfig.asset?.selector ?? this.templateReference ?? '', runtimeConfig, runtimeId);
      const updated = await tx.runtimePreference.updateMany({ where: { userId, version: expectedVersion },
        data: { ...(makeGlobal ? { harnessId: chosenHarnessId, runtimeId } : preference.runtimeId === runtimeId ? { harnessId: chosenHarnessId } : {}), version: { increment: 1 } } });
      if (updated.count !== 1) throw new HarnessConflict('Настройки изменились');
      if (harnessId || !setting?.defaultHarnessId) await tx.userRuntimeSetting.update({ where: { userId_runtimeId: { userId, runtimeId } }, data: { defaultHarnessId: chosenHarnessId } });
      return tx.runtimePreference.findUniqueOrThrow({ where: { userId } });
    });
  }
}
