import { createHash } from 'node:crypto';
import type { PrismaClient, Prisma, Task } from '@manusru/db';
import type { ExecutionSelection, ExecutionSnapshot } from '@manusru/shared';
import { ensureBase, HarnessConflict } from './harness-library.js';

export function registryVersion(reference: string) {
  return createHash('sha256').update(reference).digest('hex');
}

export async function createSelectedTask(db: PrismaClient, input: {
  userId: string; text: string; template: string | null; executionMode: 'live' | 'demo';
  selection: ExecutionSelection; templateReference: string; modelId: string;
}) {
  return db.$transaction(async (tx) => {
    const preference = await ensureBase(tx, input.userId);
    if (input.selection.preferenceVersion !== undefined && input.selection.preferenceVersion !== preference.version) {
      throw new HarnessConflict('Настройки изменились');
    }
    const explicit = input.selection.runtimeId != null;
    const revisionId = explicit ? input.selection.harnessRevisionId! : undefined;
    const harness = explicit
      ? await tx.harness.findFirst({ where: { userId: input.userId, deletedAt: null, currentRevisionId: revisionId } })
      : await tx.harness.findFirst({ where: { id: preference.harnessId, userId: input.userId, deletedAt: null } });
    if (!harness?.currentRevisionId) throw new HarnessConflict('Выбор harness устарел');
    const revision = await tx.harnessRevision.findFirst({ where: { id: harness.currentRevisionId, harnessId: harness.id } });
    if (!revision) throw new HarnessConflict('Ревизия harness недоступна');
    const snapshot: ExecutionSnapshot = {
      schemaVersion: 1, runtimeId: 'claude', adapterVersion: 's1-claude', runtimeVersion: null,
      templateReference: input.templateReference, registryVersion: registryVersion(input.templateReference),
      templateIdentityKind: 'alias', imageDigest: null,
      harnessId: harness.id, harnessName: harness.name, harnessRevisionId: revision.id,
      instructionDigest: revision.digest, instructions: revision.instructions,
      preparationFingerprint: registryVersion(input.templateReference), modelId: input.modelId,
    };
    const task = await tx.task.create({ data: {
      userId: input.userId, inputText: input.text, template: input.template as Task['template'],
      executionMode: input.executionMode, status: 'pending', executionSnapshot: snapshot as Prisma.InputJsonValue,
    } });
    return { task, snapshot };
  });
}
