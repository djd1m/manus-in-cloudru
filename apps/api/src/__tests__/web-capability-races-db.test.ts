import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@manusru/db';
import { createTaskWebCapability } from '../services/web-capability.js';
import { reconcileWebRequests, reserveWebRequest } from '../services/web-budget.js';
import { webSnapshot } from './web-snapshot-fixture.js';
import { webMcpAssetDigest, webMcpConfigDigest } from '@manusru/sandbox';

const db = new PrismaClient();
const accountId = `s5a-race-${randomUUID()}`;
const owners: string[] = [];
const tasks: string[] = [];
const binding = (runtimeId: 'claude' | 'codex' | 'opencode' | 'hermes' = 'claude') => ({ version: 1 as const,
  ...(runtimeId === 'claude' ? {} : { runtimeId }), providerAccountId: accountId, policyRevision: 'v1',
  bundleDigest: webMcpAssetDigest(), configDigest: webMcpConfigDigest(runtimeId), generation: randomUUID() });
const searchBody = () => ({ query: 'fixture', total_results: 1, page: 1,
  results: [{ position: 1, site_name: 'Fixture', url: 'https://example.org/', title: 'Fixture', snippet: 'source' }] });
async function ownedTask(runtimeId: 'claude' | 'codex' | 'opencode' | 'hermes' = 'claude') {
  const user = await db.user.create({ data: { email: `${randomUUID()}@test.example`, name: 'Web race fixture' } });
  owners.push(user.id);
  const web = binding(runtimeId);
  const task = await db.task.create({ data: { userId: user.id, inputText: 'fixture', status: 'executing', purpose: 'user',
    executionDeadlineAt: new Date(Date.now() + 60_000), executionSnapshot: webSnapshot(runtimeId, web) } });
  tasks.push(task.id);
  return { taskId: task.id, ownerId: user.id, binding: web };
}
const callSearch = (host: ReturnType<typeof createTaskWebCapability>) =>
  host.call({ id: randomUUID(), tool: 'search', args: { query: 'fixture' } });

describe.skipIf(process.env.RUN_DB_TESTS !== '1')('web host races with real PostgreSQL', () => {
  beforeAll(async () => {
    await db.$connect();
    await db.webProviderAccountPolicy.create({ data: { id: accountId, revision: 'v1', enabled: true,
      searchCap: 100, fetchCap: 100 } });
  });
  afterAll(async () => {
    await db.task.deleteMany({ where: { id: { in: tasks } } });
    await db.user.deleteMany({ where: { id: { in: owners } } });
    await db.webRequestReceipt.deleteMany({ where: { accountId } });
    await db.webProviderAccountPolicy.deleteMany({ where: { id: accountId } });
    await db.$disconnect();
  });

  test('two per task and four per service refuse excess before reservation or dispatch', async () => {
    const a = await ownedTask(); const b = await ownedTask(); const c = await ownedTask();
    const releases: Array<() => void> = [];
    let closed = false;
    const transport = vi.fn(async () => closed ? Response.json(searchBody()) : new Promise<Response>((resolve) => {
      releases.push(() => resolve(Response.json(searchBody())));
    }));
    const hosts = [a, b, c].map((task) => createTaskWebCapability(db, { ...task, apiKey: 'synthetic', transport }));
    const pending = [callSearch(hosts[0]!), callSearch(hosts[0]!)];
    try {
      await vi.waitFor(() => expect(transport).toHaveBeenCalledTimes(2));
      expect(await callSearch(hosts[0]!)).toEqual({ error: 'busy' });
      expect(transport).toHaveBeenCalledTimes(2);
      expect(await db.webRequestReceipt.count({ where: { accountId } })).toBe(2);
      pending.push(callSearch(hosts[1]!), callSearch(hosts[1]!));
      await vi.waitFor(() => expect(transport).toHaveBeenCalledTimes(4));
      expect(await callSearch(hosts[2]!)).toEqual({ error: 'busy' });
      expect(transport).toHaveBeenCalledTimes(4);
      expect(await db.webRequestReceipt.count({ where: { accountId } })).toBe(4);
      expect((await db.webRequestReceipt.aggregate({ where: { accountId }, _sum: { searchUnits: true } }))._sum.searchUnits).toBe(4);
    } finally {
      closed = true;
      releases.forEach((release) => release());
      await Promise.allSettled(pending);
    }
    expect((await Promise.all(pending)).every((value) => 'results' in value)).toBe(true);
    expect(transport).toHaveBeenCalledTimes(4);
  });

  test('revoke after reservation but before dispatch retains one unit and sends no provider request', async () => {
    const task = await ownedTask();
    let release!: () => void;
    let entered!: () => void;
    const waiting = new Promise<void>((resolve) => { release = resolve; });
    const reached = new Promise<void>((resolve) => { entered = resolve; });
    const gated = db.$extends({ query: { task: { async findFirst({ args, query }) {
      const value = await query(args);
      if (args.select && 'cancelRequestedAt' in args.select && !('purpose' in args.select)) {
        entered(); await waiting;
      }
      return value;
    } } } }) as unknown as PrismaClient;
    const transport = vi.fn(async () => Response.json(searchBody()));
    const host = createTaskWebCapability(gated, { ...task, apiKey: 'synthetic', transport });
    const pending = callSearch(host);
    await reached;
    host.revoke(); release();
    expect(await pending).toEqual({ error: 'revoked' });
    expect(transport).not.toHaveBeenCalled();
    const receipt = await db.webRequestReceipt.findFirstOrThrow({ where: { taskId: task.taskId } });
    expect(receipt).toMatchObject({ status: 'unknown', searchUnits: 1 });
    const spent = (await db.webRequestReceipt.aggregate({ where: { accountId }, _sum: { searchUnits: true } }))._sum.searchUnits!;
    await db.webProviderAccountPolicy.update({ where: { id: accountId }, data: { searchCap: spent } });
    try {
      const next = await ownedTask();
      const replacement = createTaskWebCapability(db, { ...next, apiKey: 'synthetic', transport });
      expect(await callSearch(replacement)).toEqual({ error: 'quota_exhausted' });
      expect(transport).not.toHaveBeenCalled();
      replacement.revoke();
    } finally {
      await db.webProviderAccountPolicy.update({ where: { id: accountId }, data: { searchCap: 100 } });
    }
  });

  test('revoke during a provider body aborts it, marks unknown and delivers no stale result', async () => {
    const task = await ownedTask();
    let bodyCancelled = false;
    const transport = vi.fn(async (_url: unknown, _options: RequestInit) => new Response(new ReadableStream({
      start(controller) { controller.enqueue(new TextEncoder().encode('{"query":"fixture",')); },
      cancel() { bodyCancelled = true; },
    }), { status: 200 }));
    const host = createTaskWebCapability(db, { ...task, apiKey: 'synthetic', transport: transport as typeof fetch });
    const pending = callSearch(host);
    await vi.waitFor(() => expect(transport).toHaveBeenCalledOnce());
    host.revoke();
    expect(await pending).toEqual({ error: 'revoked' });
    await vi.waitFor(() => expect(bodyCancelled).toBe(true));
    expect((await db.webRequestReceipt.findFirstOrThrow({ where: { taskId: task.taskId } })).status).toBe('unknown');
  });

  test.each(['claude', 'codex', 'opencode', 'hermes'] as const)(
    'stale generation and policy revision refuse %s; reconciliation retains spent history', async (runtimeId) => {
    const active = await ownedTask(runtimeId); const terminal = await ownedTask(runtimeId);
    const replaced = await ownedTask(runtimeId);
    const transport = vi.fn(async () => Response.json(searchBody()));
    const oldBinding = replaced.binding;
    const newBinding = binding(runtimeId);
    await db.task.update({ where: { id: replaced.taskId },
      data: { executionSnapshot: webSnapshot(runtimeId, newBinding) } });
    expect(await callSearch(createTaskWebCapability(db, { ...replaced, binding: oldBinding, apiKey: 'synthetic', transport })))
      .toEqual({ error: 'stale_task' });
    expect(transport).not.toHaveBeenCalled();
    const pending = await Promise.all([active, terminal, replaced].map((task) =>
      reserveWebRequest(db, { ...task, binding: task === replaced ? newBinding : task.binding, requestId: randomUUID(),
        args: { tool: 'search', query: 'fixture' } })));
    expect(pending.every((value) => value.kind === 'reserved')).toBe(true);
    await db.task.update({ where: { id: terminal.taskId }, data: { status: 'completed' } });
    await db.task.update({ where: { id: replaced.taskId },
      data: { executionSnapshot: webSnapshot(runtimeId, binding(runtimeId)) } });
    await reconcileWebRequests(db);
    const statuses = await Promise.all([active, terminal, replaced].map(async (task) =>
      (await db.webRequestReceipt.findFirstOrThrow({ where: { taskId: task.taskId } })).status));
    expect(statuses).toEqual(['reserved', 'unknown', 'unknown']);
    const units = (await db.webRequestReceipt.aggregate({ where: { accountId }, _sum: { searchUnits: true } }))._sum.searchUnits;
    expect(await callSearch(createTaskWebCapability(db, { ...active, apiKey: 'changed-key', transport })))
      .toHaveProperty('results');
    expect(transport).toHaveBeenCalledOnce();
    const rotatedUnits = (await db.webRequestReceipt.aggregate({ where: { accountId }, _sum: { searchUnits: true } }))._sum.searchUnits;
    expect(rotatedUnits).toBe((units ?? 0) + 1);
    await db.webProviderAccountPolicy.update({ where: { id: accountId }, data: { revision: 'v2' } });
    expect(await callSearch(createTaskWebCapability(db, { ...active, apiKey: 'changed-key', transport })))
      .toEqual({ error: 'unavailable' });
    await db.task.delete({ where: { id: replaced.taskId } });
    expect((await db.webRequestReceipt.aggregate({ where: { accountId }, _sum: { searchUnits: true } }))._sum.searchUnits).toBe(rotatedUnits);
    expect(transport).toHaveBeenCalledOnce();
    await db.webProviderAccountPolicy.update({ where: { id: accountId }, data: { revision: 'v1' } });
  });

  test.each(['claude', 'codex', 'opencode', 'hermes'] as const)(
    'reconciles dispatched %s history without redispatch across host restart or generation change', async (runtimeId) => {
    const task = await ownedTask(runtimeId);
    const requestId = randomUUID();
    const args = { tool: 'search' as const, query: 'fixture' };
    const transport = vi.fn(async () => Response.json(searchBody()));
    const original = await reserveWebRequest(db, { ...task, requestId, args });
    expect(original.kind).toBe('reserved');
    if (original.kind !== 'reserved') throw new Error('Expected initial reservation');
    await db.webRequestReceipt.update({ where: { id: original.id }, data: { status: 'dispatched' } });
    const nextBinding = { ...task.binding, generation: randomUUID() };
    await db.task.update({ where: { id: task.taskId }, data: { executionSnapshot: webSnapshot(runtimeId, nextBinding) } });
    await reconcileWebRequests(db);
    expect((await db.webRequestReceipt.findUniqueOrThrow({ where: { id: original.id } })).status).toBe('unknown');
    // A restored old snapshot models a restarted worker seeing the same relay request.
    await db.task.update({ where: { id: task.taskId }, data: { executionSnapshot: webSnapshot(runtimeId, task.binding) } });
    const restarted = createTaskWebCapability(db, { ...task, apiKey: 'synthetic', transport });
    expect(await restarted.call({ id: requestId, tool: 'search', args: { query: 'fixture' } }))
      .toEqual({ error: 'unknown_outcome' });
    expect(await db.webRequestReceipt.count({ where: { taskId: task.taskId } })).toBe(1);
    expect((await db.webRequestReceipt.aggregate({ where: { taskId: task.taskId },
      _sum: { searchUnits: true } }))._sum.searchUnits).toBe(1);
    expect(transport).not.toHaveBeenCalled();
    restarted.revoke();
    await db.task.update({ where: { id: task.taskId }, data: { executionSnapshot: webSnapshot(runtimeId, nextBinding) } });
    const obsolete = createTaskWebCapability(db, { ...task, apiKey: 'synthetic', transport });
    expect(await obsolete.call({ id: requestId, tool: 'search', args: { query: 'fixture' } }))
      .toEqual({ error: 'stale_task' });
    obsolete.revoke();
    expect(await db.webRequestReceipt.count({ where: { taskId: task.taskId } })).toBe(1);
    const next = createTaskWebCapability(db, { ...task, binding: nextBinding, apiKey: 'synthetic', transport });
    expect(await next.call({ id: requestId, tool: 'search', args: { query: 'fixture' } })).toHaveProperty('results');
    expect(await db.webRequestReceipt.count({ where: { taskId: task.taskId } })).toBe(2);
    expect((await db.webRequestReceipt.aggregate({ where: { taskId: task.taskId },
      _sum: { searchUnits: true } }))._sum.searchUnits).toBe(2);
    expect(transport).toHaveBeenCalledOnce();
    next.revoke();
  });
});
