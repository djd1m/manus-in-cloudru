import { createHash } from 'node:crypto';
import type { Prisma, PrismaClient } from '@manusru/db';
import { HarnessSourceManifestSchema, type HarnessSourceManifest } from '@manusru/shared';
import { lockHarnessOwner, HarnessConflict, HarnessMissing, instructionDigest } from './harness-library.js';
import { SourceInputError, type InspectedSource } from './harness-archive.js';

export class PreviewExpired extends Error {}
export class HarnessImportService {
  constructor(private readonly db: PrismaClient) {}
  async create(userId: string, input: { kind: 'catalogue' | 'upload' | 'git'; ref: string; commit?: string; proposedName: string; inspected: InspectedSource; targetHarnessId?: string; expectedRevisionId?: string; expectedName?: string; transportDigest: string }) {
    return this.db.$transaction(async (tx) => {
      await lockHarnessOwner(tx, userId);
      const expired = await tx.harnessImportPreview.findMany({ where: { userId, expiresAt: { lt: new Date() }, confirmedHarnessId: null }, select: { id: true, sourceId: true } });
      await tx.harnessImportPreview.deleteMany({ where: { id: { in: expired.map((p) => p.id) } } });
      for (const p of expired) {
        const referenced = await tx.harnessRevision.count({ where: { sourceId: p.sourceId } });
        const previews = await tx.harnessImportPreview.count({ where: { sourceId: p.sourceId } });
        if (!referenced && !previews) await tx.harnessSource.delete({ where: { id: p.sourceId } });
      }
      if (await tx.harnessImportPreview.count({ where: { userId, expiresAt: { gt: new Date() }, confirmedHarnessId: null } }) >= 5) throw new SourceInputError('Слишком много активных просмотров. Завершите или подождите 30 минут', 429);
      if (input.targetHarnessId) {
        const target = await tx.harness.findFirst({ where: { id: input.targetHarnessId, userId, deletedAt: null } });
        if (!target) throw new HarnessMissing();
        if (target.currentRevisionId !== input.expectedRevisionId || target.name !== input.expectedName) throw new HarnessConflict('Исходный набор изменился');
      }
      const source = await tx.harnessSource.create({ data: { userId, sourceKind: input.kind, sourceRef: input.ref.slice(0, 2048), resolvedCommit: input.commit ?? null, transportDigest: input.transportDigest, contentDigest: input.inspected.contentDigest, manifest: input.inspected.manifest as Prisma.InputJsonValue, bundle: Uint8Array.from(input.inspected.bundle) } });
      const preview = await tx.harnessImportPreview.create({ data: { userId, sourceId: source.id, proposedName: (input.targetHarnessId ? input.expectedName! : input.proposedName).slice(0,100), targetHarnessId: input.targetHarnessId, expectedRevisionId: input.expectedRevisionId, expectedName: input.expectedName, expiresAt: new Date(Date.now() + 30 * 60_000) } });
      return this.present(preview, source);
    });
  }
  private present(preview: { id: string; proposedName: string; expiresAt: Date; confirmedHarnessId: string | null; targetHarnessId: string | null; confirmedRevisionId: string | null }, source: { sourceKind: string; sourceRef: string; resolvedCommit: string | null; contentDigest: string; manifest: unknown }) {
    return { id: preview.id, proposedName: preview.proposedName, expiresAt: preview.expiresAt.toISOString(), confirmedHarnessId: preview.confirmedHarnessId, confirmedRevisionId: preview.confirmedRevisionId, targetHarnessId: preview.targetHarnessId,
      source: { sourceKind: source.sourceKind, sourceRef: source.sourceRef, resolvedCommit: source.resolvedCommit, contentDigest: source.contentDigest, manifest: HarnessSourceManifestSchema.parse(source.manifest) } };
  }
  async get(userId: string, id: string) {
    const preview = await this.db.harnessImportPreview.findFirst({ where: { id, userId }, include: { source: true } });
    if (!preview) throw new HarnessMissing();
    if (!preview.confirmedHarnessId && preview.expiresAt.getTime() < Date.now()) throw new PreviewExpired();
    const result = this.present(preview, preview.source);
    if (!preview.confirmedHarnessId || !preview.confirmedRevisionId) return { ...result, confirmedSelection: null };
    const revision = await this.db.harnessRevision.findUnique({ where: { id: preview.confirmedRevisionId } });
    return { ...result, confirmedSelection: preview.confirmedDisplayName && revision ? { displayName: preview.confirmedDisplayName, selectedSourceEntries: revision.selectedSourceEntries as string[] } : null };
  }
  async confirm(userId: string, id: string, input: { expectedContentDigest: string; displayName?: string; selectedSourceEntries?: string[] }) {
    return this.db.$transaction(async (tx) => {
      await lockHarnessOwner(tx, userId);
      const preview = await tx.harnessImportPreview.findFirst({ where: { id, userId }, include: { source: true } });
      if (!preview) throw new HarnessMissing();
      const manifest: HarnessSourceManifest = HarnessSourceManifestSchema.parse(preview.source.manifest);
      const name = input.displayName?.trim() || (preview.targetHarnessId ? preview.expectedName! : preview.proposedName);
      if (!name || name.length > 100) throw new SourceInputError('Неверное название', 400);
      const entries = input.selectedSourceEntries ?? (manifest.candidates.length === 1 ? manifest.candidates : []);
      const fingerprint = createHash('sha256').update(JSON.stringify({ name, entries, digest: input.expectedContentDigest })).digest('hex');
      if (preview.confirmedHarnessId) {
        if (preview.confirmationFingerprint !== fingerprint) throw new HarnessConflict('Этот просмотр уже подтверждён с другим выбором');
        return { harnessId: preview.confirmedHarnessId, revisionId: preview.confirmedRevisionId! };
      }
      if (manifest.candidates.length ? (entries.length !== 1 || !manifest.candidates.includes(entries[0])) : entries.length !== 0) throw new SourceInputError('Выберите один файл инструкции', 422);
      if (preview.expiresAt.getTime() < Date.now()) throw new PreviewExpired();
      if (preview.source.contentDigest !== input.expectedContentDigest) throw new HarnessConflict('Источник изменился');
      let harnessId: string; let overlay = ''; let recipe: Prisma.InputJsonValue | undefined;
      if (preview.targetHarnessId) {
        const target = await tx.harness.findFirst({ where: { id: preview.targetHarnessId, userId, deletedAt: null } });
        if (!target) throw new HarnessMissing();
        if (target.currentRevisionId !== preview.expectedRevisionId || target.name !== preview.expectedName) throw new HarnessConflict('Исходный набор изменился');
        const preference = await tx.runtimePreference.findUnique({ where: { userId } });
        const current = await tx.harnessRevision.findUniqueOrThrow({ where: { id: target.currentRevisionId! } });
        const runtimeDefault = await tx.userRuntimeSetting.findFirst({ where: { userId, defaultHarnessId: target.id }, select: { runtimeId: true } });
        if ((preference?.harnessId === target.id || runtimeDefault) && (manifest.eligibility !== 'passive' || current.recipe)) throw new HarnessConflict('Сначала выберите другой набор по умолчанию');
        harnessId = target.id; overlay = current.instructions; recipe = current.recipe as Prisma.InputJsonValue ?? undefined;
      } else {
        const harness = await tx.harness.create({ data: { userId, name, currentRevisionId: null } }); harnessId = harness.id;
      }
      const revision = await tx.harnessRevision.create({ data: { harnessId, instructions: overlay, digest: instructionDigest(overlay), sourceId: preview.sourceId, selectedSourceEntries: entries, recipe } });
      await tx.harness.update({ where: { id: harnessId }, data: { name, currentRevisionId: revision.id } });
      await tx.harnessImportPreview.update({ where: { id }, data: { confirmedHarnessId: harnessId, confirmedRevisionId: revision.id, confirmedDisplayName: name, confirmationFingerprint: fingerprint } });
      return { harnessId, revisionId: revision.id };
    });
  }
}
