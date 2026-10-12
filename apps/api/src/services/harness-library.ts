import { createHash } from 'node:crypto';
import { HarnessRecipeSchema, modelContextLength, type HarnessRecipe } from '@manusru/shared';
import type { Prisma, PrismaClient } from '@manusru/db';
import { loadPreparationConfig, type PreparationConfig } from './harness-preparation-config.js';
import { preparationFingerprint, currentRecipe } from './harness-preparation-state.js';
import { helperDigest } from '@manusru/sandbox';
import { requirePersonalReady } from './runtime-admission.js';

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
    private readonly preparationConfig?: PreparationConfig) {}

  async list(userId: string) {
    return this.db.$transaction(async (tx) => {
      const preference = await ensureBase(tx, userId);
      const harnesses = await tx.harness.findMany({ where: { userId, deletedAt: null }, orderBy: { createdAt: 'asc' }, include: { revisions: { include: { source: { select: { sourceKind: true, sourceRef: true, resolvedCommit: true, contentDigest: true, manifest: true } } } } } });
      const config = this.preparationConfig ?? loadPreparationConfig();
      const model = await tx.fmSettings.findUnique({ where: { userId }, select: { model: true } });
      const metadataReason = model && modelContextLength(model.model) === null ? 'Контекст выбранной модели неизвестен' : null;
      const validations = await tx.harnessValidation.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 100, include: { revision: { select: { harnessId: true } } } });
      const fingerprints = harnesses.flatMap((h) => {
        const revision = h.revisions.find((r) => r.id === h.currentRevisionId);
        const recipe = revision && currentRecipe(revision.recipe);
        return this.preparationRuntimeAvailable && revision && recipe && config.asset && model && !metadataReason
          && config.asset.helperSha256 === helperDigest() && (!this.templateReference || config.asset.selector === this.templateReference)
          ? [preparationFingerprint({ harnessId: h.id, recipe, sourceDigest: revision.source?.contentDigest ?? null,
            entries: revision.selectedSourceEntries as string[], asset: config.asset, modelId: model.model })] : [];
      });
      const eligible = fingerprints.length ? await tx.harnessValidation.findMany({ where: { userId,
        fingerprint: { in: fingerprints }, kind: 'preparation', status: 'succeeded', cleanupState: 'confirmed' },
        select: { fingerprint: true } }) : [];
      const eligibleFingerprints = new Set(eligible.map((v) => v.fingerprint));
      return { preference, preparationConfigured: Boolean(this.preparationRuntimeAvailable && config.asset && config.asset.helperSha256 === helperDigest() && (!this.templateReference || config.asset.selector === this.templateReference)), preparationReason: metadataReason ?? (!this.preparationRuntimeAvailable ? 'Реальная среда E2B недоступна' : config.reason ?? (config.asset?.helperSha256 !== helperDigest() ? 'Версия helper не совпадает с операторским asset' : config.asset && this.templateReference && config.asset.selector !== this.templateReference ? 'Версия среды не совпадает с операторским asset' : null)),
        harnesses: harnesses.map(({ revisions, ...h }) => {
          const currentRevision = revisions.find((r) => r.id === h.currentRevisionId)!;
          const recipe = currentRecipe(currentRevision.recipe);
          const fingerprint = this.preparationRuntimeAvailable && recipe && config.asset && model && !metadataReason && config.asset.helperSha256 === helperDigest() && (!this.templateReference || config.asset.selector === this.templateReference)
            ? preparationFingerprint({ harnessId: h.id, recipe, sourceDigest: currentRevision.source?.contentDigest ?? null,
              entries: currentRevision.selectedSourceEntries as string[], asset: config.asset, modelId: model.model }) : null;
          const checked = fingerprint ? eligibleFingerprints.has(fingerprint) : false;
          const recent = validations.find((v) => v.revision.harnessId === h.id && (!['succeeded', 'failed', 'cancelled', 'timed_out'].includes(v.status) || ['pending', 'failed', 'unknown'].includes(v.cleanupState)))
            ?? validations.find((v) => v.harnessRevisionId === currentRevision.id);
          return { ...h, currentRevision, preparation: { fingerprint, eligible: checked,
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
      const current = await tx.harnessRevision.findUniqueOrThrow({ where: { id: expectedRevisionId } });
      const preference = await tx.runtimePreference.findUnique({ where: { userId } });
      if (preference?.harnessId === id && parsed) throw new HarnessConflict('Сначала выберите другой набор по умолчанию');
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
      const runtimeDefault = await tx.userRuntimeSetting.findUnique({ where: { userId_runtimeId: { userId, runtimeId: 'claude' } }, select: { defaultHarnessId: true } });
      if (runtimeDefault?.defaultHarnessId === id) throw new HarnessConflict('Сначала выберите другой harness по умолчанию');
      const outstanding = await tx.harnessValidation.findFirst({ where: { userId, revision: { harnessId: id }, OR: [
        { status: { notIn: ['succeeded', 'failed', 'cancelled', 'timed_out'] } },
        { cleanupState: { in: ['pending', 'failed', 'unknown'] } },
      ] } });
      if (outstanding) throw new HarnessConflict('Сначала завершите проверку и очистку среды');
      await tx.harness.update({ where: { id }, data: { deletedAt: new Date() } });
    });
  }

  async setDefault(userId: string, harnessId: string, expectedVersion: number) {
    return this.db.$transaction(async (tx) => {
      const preference = await ensureBase(tx, userId);
      if (preference.version !== expectedVersion) throw new HarnessConflict('Настройки изменились');
      const harness = await tx.harness.findFirst({ where: { id: harnessId, userId, deletedAt: null } });
      if (!harness) throw new HarnessConflict('Harness недоступен');
      const revision = await tx.harnessRevision.findUniqueOrThrow({ where: { id: harness.currentRevisionId! }, include: { source: true } });
      if (revision.recipe) {
        const config = this.preparationConfig ?? loadPreparationConfig();
        const model = await tx.fmSettings.findUnique({ where: { userId }, select: { model: true } });
        const recipe = currentRecipe(revision.recipe);
        if (model && modelContextLength(model.model) === null) throw new HarnessConflict('Контекст выбранной модели неизвестен');
        if (!this.preparationRuntimeAvailable || !config.asset || !model || !recipe || config.asset.helperSha256 !== helperDigest() || (this.templateReference && config.asset.selector !== this.templateReference)) throw new HarnessConflict('Подготовка среды недоступна');
        const fingerprint = preparationFingerprint({ harnessId: harness.id, recipe, sourceDigest: revision.source?.contentDigest ?? null,
          entries: revision.selectedSourceEntries as string[], asset: config.asset, modelId: model.model });
        const valid = await tx.harnessValidation.findFirst({ where: { userId, fingerprint, kind: 'preparation', status: 'succeeded', cleanupState: 'confirmed' } });
        if (!valid) throw new HarnessConflict('Сначала проверьте команды подготовки');
      } else if (revision.source && (revision.source.manifest as { eligibility?: string }).eligibility !== 'passive') throw new HarnessConflict('Источник требует подготовки');
      const runtimeConfig = this.preparationConfig ?? loadPreparationConfig();
      await requirePersonalReady(tx, userId, this.templateReference ?? runtimeConfig.asset?.selector ?? '', runtimeConfig);
      const updated = await tx.runtimePreference.updateMany({ where: { userId, version: expectedVersion },
        data: { harnessId, runtimeId: 'claude', version: { increment: 1 } } });
      if (updated.count !== 1) throw new HarnessConflict('Настройки изменились');
      await tx.userRuntimeSetting.update({ where: { userId_runtimeId: { userId, runtimeId: 'claude' } }, data: { defaultHarnessId: harnessId } });
      return tx.runtimePreference.findUniqueOrThrow({ where: { userId } });
    });
  }
}
