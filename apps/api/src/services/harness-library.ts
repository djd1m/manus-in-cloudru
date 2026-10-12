import { createHash } from 'node:crypto';
import type { Prisma, PrismaClient } from '@manusru/db';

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
  constructor(private readonly db: PrismaClient) {}

  async list(userId: string) {
    return this.db.$transaction(async (tx) => {
      const preference = await ensureBase(tx, userId);
      const harnesses = await tx.harness.findMany({ where: { userId, deletedAt: null }, orderBy: { createdAt: 'asc' }, include: { revisions: { include: { source: { select: { sourceKind: true, sourceRef: true, resolvedCommit: true, contentDigest: true, manifest: true } } } } } });
      return { preference, harnesses: harnesses.map(({ revisions, ...h }) => ({ ...h, currentRevision: revisions.find((r) => r.id === h.currentRevisionId)! })) };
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
      const revision = await tx.harnessRevision.create({ data: { harnessId: id, instructions, digest: instructionDigest(instructions), sourceId: current.sourceId, selectedSourceEntries: current.selectedSourceEntries as Prisma.InputJsonValue } });
      return tx.harness.update({ where: { id }, data: { name, currentRevisionId: revision.id } });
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
      if (revision.source && (revision.source.manifest as { eligibility?: string }).eligibility !== 'passive') throw new HarnessConflict('Источник требует подготовки');
      return tx.runtimePreference.update({ where: { userId }, data: { harnessId, runtimeId: 'claude', version: { increment: 1 } } });
    });
  }
}
