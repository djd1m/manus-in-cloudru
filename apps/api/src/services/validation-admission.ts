import type { Prisma } from '@manusru/db';

/** Called with the owner row locked by the caller. Covers both validation engines. */
export async function ownerValidationSlotBusy(tx: Prisma.TransactionClient, userId: string): Promise<boolean> {
  const recipe = await tx.harnessValidation.findFirst({ where: { userId, OR: [
    { status: { notIn: ['succeeded', 'failed', 'cancelled', 'timed_out'] } },
    { cleanupState: { in: ['pending', 'failed', 'unknown'] } },
  ] }, select: { id: true } });
  if (recipe) return true;
  const task = await tx.task.findFirst({ where: { userId, lifecycleVersion: 2, OR: [
    { status: { in: ['completed', 'failed', 'interrupted'] }, cleanupState: { in: ['unknown', 'pending', 'failed'] } },
    { purpose: 'runtime_validation', status: { in: ['pending', 'creating_sandbox', 'executing'] } },
  ] }, select: { id: true } });
  return Boolean(task);
}
