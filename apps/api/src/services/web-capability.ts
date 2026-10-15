import type { PrismaClient } from '@manusru/db';
import type { TaskWebBinding } from '@manusru/shared';
import { canonicalWebInput, createTinyFishProvider } from './tinyfish-provider.js';
import { reserveWebRequest, settleWebRequest } from './web-budget.js';

let serviceActive = 0;
const taskActive = new Map<string, number>();

export function createTaskWebCapability(db: PrismaClient, input: { taskId: string; ownerId: string; binding: TaskWebBinding;
  apiKey: string; transport?: typeof fetch }) {
  const provider = createTinyFishProvider(input.apiKey, input.transport);
  let revoked = false;
  const aborters = new Set<AbortController>();
  return {
    revoke() { revoked = true; for (const controller of aborters) controller.abort(); },
    async call(frame: { id: string; tool: string; args: unknown }) {
      if (revoked || serviceActive >= 4 || (taskActive.get(input.taskId) ?? 0) >= 2) return { error: revoked ? 'revoked' : 'busy' };
      let args;
      try {
        if (!frame.args || typeof frame.args !== 'object' || Array.isArray(frame.args) || Object.hasOwn(frame.args, 'tool')) throw new Error('invalid');
        args = canonicalWebInput({ tool: frame.tool, ...frame.args });
      }
      catch { return { error: 'invalid_arguments' }; }
      serviceActive++; taskActive.set(input.taskId, (taskActive.get(input.taskId) ?? 0) + 1);
      const controller = new AbortController(); aborters.add(controller);
      try {
        const receipt = await reserveWebRequest(db, { taskId: input.taskId, ownerId: input.ownerId,
          binding: input.binding, requestId: frame.id, args });
        if (receipt.kind === 'duplicate') {
          if (receipt.status === 'failed' && receipt.outcome && typeof receipt.outcome === 'object') return receipt.outcome;
          return { error: receipt.status === 'completed' ? 'outcome_unavailable'
            : receipt.status === 'unknown' ? 'unknown_outcome' : 'in_progress',
          ...(receipt.status === 'completed' ? { metadata: receipt.outcome } : {}) };
        }
        const current = await db.task.findFirst({ where: { id: input.taskId, userId: input.ownerId },
          select: { status: true, cancelRequestedAt: true } });
        if (revoked || current?.status !== 'executing' || current.cancelRequestedAt || receipt.deadlineAt - Date.now() <= 1000) {
          await settleWebRequest(db, receipt.id, 'unknown'); return { error: 'revoked' };
        }
        await db.webRequestReceipt.update({ where: { id: receipt.id }, data: { status: 'dispatched' } });
        try {
          const result = await provider(args, receipt.deadlineAt, controller.signal);
          if (revoked) { await settleWebRequest(db, receipt.id, 'unknown'); return { error: 'revoked' }; }
          const sourceUrls = result.results.map((entry) => entry.url).filter((url): url is string => typeof url === 'string').slice(0, 10);
          await settleWebRequest(db, receipt.id, 'completed', { retrievedAt: result.retrievedAt, sourceUrls,
            resultCount: result.results.length, cachedContent: false });
          return result;
        } catch (error) {
          if (revoked) { await settleWebRequest(db, receipt.id, 'unknown'); return { error: 'revoked' }; }
          const category = error && typeof error === 'object' && 'category' in error ? String(error.category) : 'provider_error';
          const retryAfterMs = error && typeof error === 'object' && 'retryAfterMs' in error && typeof error.retryAfterMs === 'number'
            ? error.retryAfterMs : undefined;
          const result = { error: category, ...(retryAfterMs ? { retryAfterMs } : {}) };
          await settleWebRequest(db, receipt.id, 'failed', result);
          return result;
        }
      } catch (error) {
        return { error: error && typeof error === 'object' && 'category' in error ? String(error.category) : 'unavailable' };
      } finally {
        aborters.delete(controller); serviceActive--; const count = (taskActive.get(input.taskId) ?? 1) - 1;
        if (count) taskActive.set(input.taskId, count); else taskActive.delete(input.taskId);
      }
    },
  };
}
