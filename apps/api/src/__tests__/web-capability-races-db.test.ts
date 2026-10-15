import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@manusru/db';
import { createTaskWebCapability } from '../services/web-capability.js';
import { reconcileWebRequests, reserveWebRequest } from '../services/web-budget.js';

const db = new PrismaClient();
const accountId = `s5a-race-${randomUUID()}`;
const owners: string[] = [];
const tasks: string[] = [];
const binding = () => ({ version: 1 as const, providerAccountId: accountId, policyRevision: 'v1',
  bundleDigest: 'a'.repeat(64), configDigest: 'b'.repeat(64), generation: randomUUID() });
const searchBody = () => ({ query: 'fixture', total_results: 1, page: 1,
  results: [{ position: 1, site_name: 'Fixture', url: 'https://example.org/', title: 'Fixture', snippet: 'source' }] });
async function ownedTask() {
  const user = await db.user.create({ data: { email: `${randomUUID()}@test.example`, name: 'Web race fixture' } });
  owners.push(user.id);
  const web = binding();
  const task = await db.task.create({ data: { userId: user.id, inputText: 'fixture', status: 'executing', purpose: 'user',
    executionDeadlineAt: new Date(Date.now() + 60_000), executionSnapshot: { runtimeId: 'claude', web } } });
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

  test('stale generation and policy revision refuse launch; reconciliation leaves only active matching generations', async () => {
    const active = await ownedTask(); const terminal = await ownedTask(); const replaced = await ownedTask();
    const transport = vi.fn(async () => Response.json(searchBody()));
    const oldBinding = replaced.binding;
    const newBinding = binding();
    await db.task.update({ where: { id: replaced.taskId },
      data: { executionSnapshot: { runtimeId: 'claude', web: newBinding } } });
    expect(await callSearch(createTaskWebCapability(db, { ...replaced, binding: oldBinding, apiKey: 'synthetic', transport })))
      .toEqual({ error: 'stale_task' });
    expect(transport).not.toHaveBeenCalled();
    const pending = await Promise.all([active, terminal, replaced].map((task) =>
      reserveWebRequest(db, { ...task, binding: task === replaced ? newBinding : task.binding, requestId: randomUUID(),
        args: { tool: 'search', query: 'fixture' } })));
    expect(pending.every((value) => value.kind === 'reserved')).toBe(true);
    await db.task.update({ where: { id: terminal.taskId }, data: { status: 'completed' } });
    await db.task.update({ where: { id: replaced.taskId },
      data: { executionSnapshot: { runtimeId: 'claude', web: binding() } } });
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
  });
});
