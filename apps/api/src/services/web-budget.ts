import { createHash, randomUUID } from 'node:crypto';
import type { PrismaClient } from '@manusru/db';
import { ExecutionSnapshotSchema, TaskWebBindingSchema, type WebToolInput } from '@manusru/shared';
import { webMcpAssetDigest, webMcpConfigDigest } from '@manusru/sandbox';

export class WebBudgetError extends Error { constructor(public readonly category: string) { super(category); } }
const digest = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');

export async function reserveWebRequest(db: PrismaClient, input: {
  taskId: string; ownerId: string; binding: unknown; requestId: string; args: WebToolInput;
}) {
  const binding = TaskWebBindingSchema.parse(input.binding);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input.requestId))
    throw new WebBudgetError('invalid_request');
  return db.$transaction(async (tx) => {
    // All reservations for this account serialize on the policy row, across API workers.
    const rows = await tx.$queryRaw<Array<{ id: string; enabled: boolean; revision: string; search_cap: number; fetch_cap: number }>>`
      SELECT id, enabled, revision, search_cap, fetch_cap FROM web_provider_account_policies
      WHERE id = ${binding.providerAccountId} FOR UPDATE`;
    const account = rows[0];
    if (!account?.enabled || account.revision !== binding.policyRevision) throw new WebBudgetError('unavailable');
    const task = await tx.task.findFirst({ where: { id: input.taskId, userId: input.ownerId }, select: {
      status: true, purpose: true, executionSnapshot: true, executionDeadlineAt: true, cancelRequestedAt: true } });
    const current = ExecutionSnapshotSchema.safeParse(task?.executionSnapshot);
    const snapshot = current.success ? current.data : null;
    const stored = TaskWebBindingSchema.safeParse(snapshot && 'web' in snapshot ? snapshot.web : undefined);
    if (!task || task.status !== 'executing' || task.purpose !== 'user' || task.cancelRequestedAt
      || !snapshot || ![4, 5, 6, 7].includes(snapshot.schemaVersion) || !stored.success || Object.keys(binding).some((key) =>
        stored.data[key as keyof typeof binding] !== binding[key as keyof typeof binding])
      || (snapshot.runtimeId === 'claude' ? binding.runtimeId !== undefined : binding.runtimeId !== snapshot.runtimeId)
      || binding.bundleDigest !== webMcpAssetDigest() || binding.configDigest !== webMcpConfigDigest(snapshot.runtimeId)
      || !('purpose' in snapshot) || snapshot.purpose !== 'user'
      || !task.executionDeadlineAt || task.executionDeadlineAt.getTime() - Date.now() <= 1000)
      throw new WebBudgetError('stale_task');
    const argumentDigest = digest(input.args);
    const duplicate = await tx.webRequestReceipt.findUnique({ where: { taskId_generation_requestId: {
      taskId: input.taskId, generation: binding.generation, requestId: input.requestId } } });
    if (duplicate) {
      if (duplicate.argumentDigest !== argumentDigest) throw new WebBudgetError('request_conflict');
      return { kind: 'duplicate' as const, status: duplicate.status, outcome: duplicate.outcome };
    }
    const sums = await tx.webRequestReceipt.aggregate({ where: { accountId: binding.providerAccountId },
      _sum: { searchUnits: true, fetchUnits: true } });
    const taskSums = await tx.webRequestReceipt.aggregate({ where: { taskId: input.taskId },
      _sum: { searchUnits: true, fetchUnits: true } });
    const searchUnits = input.args.tool === 'search' ? 1 : 0;
    const fetchUnits = input.args.tool === 'fetch_content' ? input.args.urls.length : 0;
    if ((sums._sum.searchUnits ?? 0) + searchUnits > account.search_cap
      || (sums._sum.fetchUnits ?? 0) + fetchUnits > account.fetch_cap
      || (taskSums._sum.searchUnits ?? 0) + searchUnits > 20
      || (taskSums._sum.fetchUnits ?? 0) + fetchUnits > 30) throw new WebBudgetError('quota_exhausted');
    const receipt = await tx.webRequestReceipt.create({ data: { id: randomUUID(), taskId: input.taskId,
      accountId: binding.providerAccountId, generation: binding.generation, requestId: input.requestId,
      tool: input.args.tool, argumentDigest, searchUnits, fetchUnits } });
    return { kind: 'reserved' as const, id: receipt.id, deadlineAt: task.executionDeadlineAt.getTime() };
  });
}

export async function settleWebRequest(db: PrismaClient, id: string, status: 'completed' | 'failed' | 'unknown', outcome?: unknown) {
  await db.webRequestReceipt.updateMany({ where: { id, status: { in: ['reserved', 'dispatched'] } },
    data: { status, settledAt: new Date(), outcome: outcome as never } });
}

export async function reconcileWebRequests(db: PrismaClient) {
  let cursor: string | undefined;
  for (;;) {
    const open = await db.webRequestReceipt.findMany({ where: { status: { in: ['reserved', 'dispatched'] } },
      select: { id: true, taskId: true, generation: true }, orderBy: { id: 'asc' }, take: 500,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}) });
    if (!open.length) break;
    for (const receipt of open) {
    const task = await db.task.findUnique({ where: { id: receipt.taskId },
      select: { status: true, executionSnapshot: true } });
    const snapshot = task?.executionSnapshot && typeof task.executionSnapshot === 'object'
      ? task.executionSnapshot as Record<string, unknown> : null;
    const web = snapshot?.web && typeof snapshot.web === 'object' ? snapshot.web as Record<string, unknown> : null;
    // A different active API worker may still own this generation. Only proven-dead
    // tasks or replaced generations are reconciled. Units remain consumed.
    if (!task || !['pending', 'creating_sandbox', 'executing'].includes(task.status)
      || web?.generation !== receipt.generation) await settleWebRequest(db, receipt.id, 'unknown');
    }
    cursor = open.at(-1)!.id;
  }
}
