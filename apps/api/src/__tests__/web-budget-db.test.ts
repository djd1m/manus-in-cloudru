import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@manusru/db';
import { reserveWebRequest, settleWebRequest } from '../services/web-budget.js';
import { webSnapshot } from './web-snapshot-fixture.js';
import { webMcpAssetDigest, webMcpConfigDigest } from '@manusru/sandbox';
import { createTaskWebCapability } from '../services/web-capability.js';

const db = new PrismaClient();
const accountId = `s5a-test-${randomUUID()}`;
const owners: string[] = [];
const tasks: string[] = [];
const binding = (generation = randomUUID()) => ({ version: 1 as const, providerAccountId: accountId,
  policyRevision: 'test-v1', bundleDigest: webMcpAssetDigest(), configDigest: webMcpConfigDigest(), generation });
async function ownedTask() {
  const user = await db.user.create({ data: { email: `${randomUUID()}@test.example`, name: 'Web budget fixture' } });
  owners.push(user.id);
  const web = binding();
  const task = await db.task.create({ data: { userId: user.id, inputText: 'test', status: 'executing',
    executionDeadlineAt: new Date(Date.now() + 60_000), executionSnapshot: webSnapshot('claude', web) } });
  tasks.push(task.id);
  return { ownerId: user.id, taskId: task.id, binding: web };
}

describe.skipIf(process.env.RUN_DB_TESTS !== '1')('web reservations with real PostgreSQL', () => {
  beforeAll(async () => { await db.$connect(); await db.webProviderAccountPolicy.create({ data: {
    id: accountId, revision: 'test-v1', enabled: true, searchCap: 1, fetchCap: 3 } }); });
  afterAll(async () => {
    await db.task.deleteMany({ where: { id: { in: tasks } } });
    await db.user.deleteMany({ where: { id: { in: owners } } });
    await db.webRequestReceipt.deleteMany({ where: { accountId } });
    await db.webProviderAccountPolicy.deleteMany({ where: { id: accountId } });
    await db.$disconnect();
  });

  test('account row lock permits only one of concurrent owners at exact boundary', async () => {
    const a = await ownedTask(); const b = await ownedTask();
    const calls = [a, b].map((task) => reserveWebRequest(db, { ...task, requestId: randomUUID(),
      args: { tool: 'search', query: 'same' } }).then((value) => value.kind, (error: { category: string }) => error.category));
    expect((await Promise.all(calls)).sort()).toEqual(['quota_exhausted', 'reserved']);
    expect((await db.webRequestReceipt.aggregate({ where: { accountId }, _sum: { searchUnits: true } }))._sum.searchUnits).toBe(1);
  });

  test('three URL units reserve atomically, duplicates never add units and changed args conflict', async () => {
    const task = await ownedTask(); const requestId = randomUUID();
    const args = { tool: 'fetch_content' as const, urls: ['https://a.example/', 'https://b.example/', 'https://c.example/'] };
    const first = await reserveWebRequest(db, { ...task, requestId, args });
    expect(first.kind).toBe('reserved');
    if (first.kind === 'reserved') await settleWebRequest(db, first.id, 'unknown');
    const again = await reserveWebRequest(db, { ...task, requestId, args });
    expect(again).toMatchObject({ kind: 'duplicate', status: 'unknown' });
    await expect(reserveWebRequest(db, { ...task, requestId, args: { tool: 'fetch_content', urls: ['https://a.example/'] } }))
      .rejects.toMatchObject({ category: 'request_conflict' });
    await expect(reserveWebRequest(db, { ...task, requestId: randomUUID(), args: { tool: 'fetch_content', urls: ['https://a.example/'] } }))
      .rejects.toMatchObject({ category: 'quota_exhausted' });
    expect((await db.webRequestReceipt.aggregate({ where: { accountId }, _sum: { fetchUnits: true } }))._sum.fetchUnits).toBe(3);
    await db.task.delete({ where: { id: task.taskId } });
    expect((await db.webRequestReceipt.aggregate({ where: { accountId }, _sum: { fetchUnits: true } }))._sum.fetchUnits).toBe(3);
  });

  test('task cap stays at 20 searches across a new generation and concurrent duplicate cannot redispatch', async () => {
    await db.webProviderAccountPolicy.update({ where: { id: accountId }, data: { searchCap: 100 } });
    const task = await ownedTask();
    await db.webRequestReceipt.createMany({ data: Array.from({ length: 19 }, () => ({
      id: randomUUID(), taskId: task.taskId, accountId, generation: randomUUID(), requestId: randomUUID(),
      tool: 'search', argumentDigest: 'a'.repeat(64), searchUnits: 1, status: 'unknown' })) });
    const requestId = randomUUID();
    const args = { tool: 'search' as const, query: 'twentieth' };
    const raced = await Promise.all([reserveWebRequest(db, { ...task, requestId, args }),
      reserveWebRequest(db, { ...task, requestId, args })]);
    expect(raced.map((item) => item.kind).sort()).toEqual(['duplicate', 'reserved']);
    await expect(reserveWebRequest(db, { ...task, requestId: randomUUID(), args }))
      .rejects.toMatchObject({ category: 'quota_exhausted' });
    expect((await db.webRequestReceipt.aggregate({ where: { taskId: task.taskId }, _sum: { searchUnits: true } }))._sum.searchUnits).toBe(20);
  });

  test('shares last account unit across native runtimes', async () => {
    const sharedAccount = `s5b-native-${randomUUID()}`;
    const ids: string[] = [];
    const owner = await db.user.create({ data: { email: `${randomUUID()}@test.example`, name: 'Native web race' } });
    try {
      await db.webProviderAccountPolicy.create({ data: { id: sharedAccount, revision: 'v1', enabled: true, searchCap: 1, fetchCap: 1 } });
      const attempts = await Promise.all((['claude', 'codex', 'opencode', 'hermes'] as const).map(async (runtimeId) => {
        const web = { ...binding(), ...(runtimeId === 'claude' ? {} : { runtimeId }),
          providerAccountId: sharedAccount, policyRevision: 'v1', configDigest: webMcpConfigDigest(runtimeId) };
        const task = await db.task.create({ data: { userId: owner.id, inputText: 'fixture', purpose: 'user', status: 'executing',
          executionDeadlineAt: new Date(Date.now() + 60_000), executionSnapshot: webSnapshot(runtimeId, web) } });
        ids.push(task.id);
        return { taskId: task.id, ownerId: owner.id, binding: web };
      }));
      for (const target of attempts) for (const donor of attempts) if (target !== donor)
        await expect(reserveWebRequest(db, { ...target, binding: { ...target.binding,
          runtimeId: donor.binding.runtimeId }, requestId: randomUUID(),
          args: { tool: 'search', query: 'transplant' } })).rejects.toMatchObject({ category: 'stale_task' });
      for (const target of attempts) for (const donor of attempts) if (target !== donor)
        await expect(reserveWebRequest(db, { ...target, binding: { ...target.binding,
          configDigest: donor.binding.configDigest }, requestId: randomUUID(),
          args: { tool: 'search', query: 'config transplant' } })).rejects.toMatchObject({ category: 'stale_task' });
      for (const target of attempts) {
        for (const [field, value] of [['generation', randomUUID()], ['policyRevision', 'other-revision'],
          ['bundleDigest', 'a'.repeat(64)]] as const) {
          await expect(reserveWebRequest(db, { ...target, binding: { ...target.binding, [field]: value },
            requestId: randomUUID(), args: { tool: 'search', query: 'single authority mutation' } }))
            .rejects.toMatchObject({ category: field === 'policyRevision' ? 'unavailable' : 'stale_task' });
        }
        await expect(reserveWebRequest(db, { ...target, ownerId: randomUUID(), requestId: randomUUID(),
          args: { tool: 'search', query: 'foreign owner' } })).rejects.toMatchObject({ category: 'stale_task' });
        for (const [change, category] of [
          [{ purpose: 'runtime_validation' as const }, 'stale_task'],
          [{ status: 'completed' as const }, 'stale_task'],
          [{ cancelRequestedAt: new Date() }, 'stale_task'],
          [{ executionDeadlineAt: new Date(Date.now() - 1000) }, 'stale_task'],
        ] as const) {
          await db.task.update({ where: { id: target.taskId }, data: change });
          await expect(reserveWebRequest(db, { ...target, requestId: randomUUID(),
            args: { tool: 'search', query: 'task authority mutation' } })).rejects.toMatchObject({ category });
          await db.task.update({ where: { id: target.taskId }, data: {
            purpose: 'user', status: 'executing', cancelRequestedAt: null,
            executionDeadlineAt: new Date(Date.now() + 60_000) } });
        }
      }
      expect(await db.webRequestReceipt.count({ where: { accountId: sharedAccount } })).toBe(0);
      for (const args of [{ tool: 'search' as const, query: 'fixture' },
        { tool: 'fetch_content' as const, urls: ['https://example.org/'] }]) {
        const outcomes = await Promise.all(attempts.map((task) => reserveWebRequest(db, { ...task,
          requestId: randomUUID(), args }).then((value) => value.kind, (error: { category: string }) => error.category)));
        expect(outcomes.sort()).toEqual(['quota_exhausted', 'quota_exhausted', 'quota_exhausted', 'reserved']);
      }
      expect(await db.webRequestReceipt.count({ where: { accountId: sharedAccount } })).toBe(2);
      const spent = await db.webRequestReceipt.aggregate({ where: { accountId: sharedAccount }, _sum: { searchUnits: true, fetchUnits: true } });
      expect(spent._sum).toMatchObject({ searchUnits: 1, fetchUnits: 1 });
    } finally {
      await db.task.deleteMany({ where: { id: { in: ids } } });
      await db.user.delete({ where: { id: owner.id } });
      await db.webRequestReceipt.deleteMany({ where: { accountId: sharedAccount } });
      await db.webProviderAccountPolicy.deleteMany({ where: { id: sharedAccount } });
    }
  });

  test('host service dispatches one mixed-runtime last unit and never redispatches a relay UUID', async () => {
    const account = `s5b-host-${randomUUID()}`;
    const owner = await db.user.create({ data: { email: `${randomUUID()}@test.example`, name: 'Host ledger fixture' } });
    const ids: string[] = [];
    const transport = vi.fn(async () => Response.json({ query: 'fixture', total_results: 1, page: 1,
      results: [{ position: 1, site_name: 'Fixture', url: 'https://example.org/', title: 'Fixture', snippet: 'source' }] }));
    try {
      await db.webProviderAccountPolicy.create({ data: { id: account, revision: 'v1', enabled: true, searchCap: 1, fetchCap: 1 } });
      const hosts = [];
      for (const runtimeId of ['claude', 'codex', 'opencode', 'hermes'] as const) {
        const web = { ...binding(), ...(runtimeId === 'claude' ? {} : { runtimeId }), providerAccountId: account,
          policyRevision: 'v1', configDigest: webMcpConfigDigest(runtimeId) };
        const task = await db.task.create({ data: { userId: owner.id, inputText: 'fixture', purpose: 'user', status: 'executing',
          executionDeadlineAt: new Date(Date.now() + 60_000), executionSnapshot: webSnapshot(runtimeId, web) } });
        ids.push(task.id);
        hosts.push(createTaskWebCapability(db, { taskId: task.id, ownerId: owner.id, binding: web,
          apiKey: 'host-only-test-sentinel', transport }));
      }
      const race = await Promise.all(hosts.map((host) => host.call({ id: randomUUID(), tool: 'search', args: { query: 'fixture' } })));
      expect(race.filter((outcome) => 'results' in outcome)).toHaveLength(1);
      expect(race.filter((outcome) => 'error' in outcome && outcome.error === 'quota_exhausted')).toHaveLength(3);
      expect(transport).toHaveBeenCalledTimes(1);
      expect(await db.webRequestReceipt.count({ where: { accountId: account } })).toBe(1);
      await db.webProviderAccountPolicy.update({ where: { id: account }, data: { searchCap: 3 } });
      const relayId = randomUUID();
      const host = hosts[0]!;
      const duplicate = await Promise.all([host.call({ id: relayId, tool: 'search', args: { query: 'again' } }),
        host.call({ id: relayId, tool: 'search', args: { query: 'again' } })]);
      expect(duplicate.filter((outcome) => 'results' in outcome)).toHaveLength(1);
      expect(transport).toHaveBeenCalledTimes(2);
      expect(await host.call({ id: relayId, tool: 'search', args: { query: 'changed' } })).toMatchObject({ error: 'request_conflict' });
      expect(transport).toHaveBeenCalledTimes(2);
      // A native JSON-RPC ID can be reused, but each callback has a fresh relay UUID.
      expect(await host.call({ id: randomUUID(), tool: 'search', args: { query: 'again' } })).toHaveProperty('results');
      expect(transport).toHaveBeenCalledTimes(3);
      expect(await host.call({ id: randomUUID(), tool: 'search', args: { query: 'again' } })).toMatchObject({ error: 'quota_exhausted' });
      expect(transport).toHaveBeenCalledTimes(3);
      await db.webProviderAccountPolicy.update({ where: { id: account }, data: { searchCap: 4 } });
      transport.mockImplementationOnce(async () => new Response('local failure', { status: 503 }));
      expect(await host.call({ id: randomUUID(), tool: 'search', args: { query: 'failed' } })).toMatchObject({ error: 'provider_503' });
      expect((await db.webRequestReceipt.findFirstOrThrow({ where: { accountId: account, status: 'failed' } })).searchUnits).toBe(1);
      expect(await host.call({ id: randomUUID(), tool: 'search', args: { query: 'after failure' } })).toMatchObject({ error: 'quota_exhausted' });
      expect(transport).toHaveBeenCalledTimes(4);
      hosts.forEach((item) => item.revoke());
    } finally {
      await db.task.deleteMany({ where: { id: { in: ids } } });
      await db.user.delete({ where: { id: owner.id } });
      await db.webRequestReceipt.deleteMany({ where: { accountId: account } });
      await db.webProviderAccountPolicy.deleteMany({ where: { id: account } });
    }
  });

  test('shares final fetched-URL host dispatch and receipt across native runtimes', async () => {
    const account = `s5b-fetch-host-${randomUUID()}`;
    const owner = await db.user.create({ data: { email: `${randomUUID()}@test.example`, name: 'Fetch host race' } });
    const ids: string[] = [];
    const url = 'https://example.org/';
    const transport = vi.fn(async () => Response.json({ results: [{ url, format: 'markdown', text: 'Fixture source',
      final_url: null, title: null, description: null, language: null, author: null, published_date: null }], errors: [] }));
    const hosts: Array<ReturnType<typeof createTaskWebCapability>> = [];
    try {
      await db.webProviderAccountPolicy.create({ data: { id: account, revision: 'v1', enabled: true,
        searchCap: 1, fetchCap: 1 } });
      for (const runtimeId of ['claude', 'codex', 'opencode', 'hermes'] as const) {
        const web = { ...binding(), ...(runtimeId === 'claude' ? {} : { runtimeId }), providerAccountId: account,
          policyRevision: 'v1', configDigest: webMcpConfigDigest(runtimeId) };
        const task = await db.task.create({ data: { userId: owner.id, inputText: 'fixture', purpose: 'user', status: 'executing',
          executionDeadlineAt: new Date(Date.now() + 60_000), executionSnapshot: webSnapshot(runtimeId, web) } });
        ids.push(task.id);
        hosts.push(createTaskWebCapability(db, { taskId: task.id, ownerId: owner.id, binding: web,
          apiKey: 'host-only-test-sentinel', transport }));
      }
      const results = await Promise.all(hosts.map((host) => host.call({ id: randomUUID(), tool: 'fetch_content', args: { urls: [url] } })));
      expect(results.filter((result) => 'results' in result)).toHaveLength(1);
      expect(results.filter((result) => 'error' in result && result.error === 'quota_exhausted')).toHaveLength(3);
      expect(transport).toHaveBeenCalledTimes(1);
      const receipts = await db.webRequestReceipt.findMany({ where: { accountId: account } });
      expect(receipts).toHaveLength(1);
      expect(receipts[0]).toMatchObject({ tool: 'fetch_content', status: 'completed', fetchUnits: 1, searchUnits: 0 });
      expect(await hosts[0]!.call({ id: randomUUID(), tool: 'fetch_content', args: { urls: [url] } }))
        .toMatchObject({ error: 'quota_exhausted' });
      expect(transport).toHaveBeenCalledTimes(1);
    } finally {
      hosts.forEach((host) => host.revoke());
      await db.task.deleteMany({ where: { id: { in: ids } } });
      await db.user.delete({ where: { id: owner.id } });
      await db.webRequestReceipt.deleteMany({ where: { accountId: account } });
      await db.webProviderAccountPolicy.deleteMany({ where: { id: account } });
    }
  });

  test('deduplicates relay UUID and refuses conflicts across native runtimes', async () => {
    const transport = vi.fn(async () => Response.json({ query: 'fixture', total_results: 1, page: 1,
      results: [{ position: 1, site_name: 'Fixture', url: 'https://example.org/', title: 'Fixture', snippet: 'source' }] }));
    const owner = await db.user.create({ data: { email: `${randomUUID()}@test.example`, name: 'Relay UUID matrix' } });
    const accounts: string[] = [];
    const ids: string[] = [];
    try {
      for (const runtimeId of ['claude', 'codex', 'opencode', 'hermes'] as const) {
        const account = `s5b-relay-${randomUUID()}`;
        accounts.push(account);
        await db.webProviderAccountPolicy.create({ data: { id: account, revision: 'v1', enabled: true, searchCap: 2, fetchCap: 1 } });
        const web = { ...binding(), ...(runtimeId === 'claude' ? {} : { runtimeId }), providerAccountId: account,
          policyRevision: 'v1', configDigest: webMcpConfigDigest(runtimeId) };
        const task = await db.task.create({ data: { userId: owner.id, inputText: 'fixture', purpose: 'user', status: 'executing',
          executionDeadlineAt: new Date(Date.now() + 60_000), executionSnapshot: webSnapshot(runtimeId, web) } });
        ids.push(task.id);
        const host = createTaskWebCapability(db, { taskId: task.id, ownerId: owner.id, binding: web,
          apiKey: 'host-only-test-sentinel', transport });
        const before = transport.mock.calls.length;
        const id = randomUUID();
        const duplicate = await Promise.all([host.call({ id, tool: 'search', args: { query: 'fixture' } }),
          host.call({ id, tool: 'search', args: { query: 'fixture' } })]);
        expect(duplicate.filter((result) => 'results' in result), runtimeId).toHaveLength(1);
        expect(duplicate.filter((result) => 'error' in result), runtimeId).toHaveLength(1);
        expect(transport.mock.calls.length, runtimeId).toBe(before + 1);
        expect(await host.call({ id, tool: 'search', args: { query: 'changed' } })).toEqual({ error: 'request_conflict' });
        transport.mockImplementationOnce(async () => new Response('local failure', { status: 503 }));
        expect(await host.call({ id: randomUUID(), tool: 'search', args: { query: 'failed' } }))
          .toEqual({ error: 'provider_503' });
        expect(transport.mock.calls.length, runtimeId).toBe(before + 2);
        expect(await host.call({ id: randomUUID(), tool: 'search', args: { query: 'fixture' } }))
          .toEqual({ error: 'quota_exhausted' });
        expect(transport.mock.calls.length, runtimeId).toBe(before + 2);
        const receipts = await db.webRequestReceipt.findMany({ where: { accountId: account } });
        expect(receipts.map((receipt) => receipt.status).sort()).toEqual(['completed', 'failed']);
        expect(receipts.reduce((sum, receipt) => sum + receipt.searchUnits, 0)).toBe(2);
        host.revoke();
        await db.task.delete({ where: { id: task.id } });
        expect(await db.webRequestReceipt.count({ where: { accountId: account } })).toBe(2);
      }
    } finally {
      await db.task.deleteMany({ where: { id: { in: ids } } });
      await db.user.delete({ where: { id: owner.id } });
      await db.webRequestReceipt.deleteMany({ where: { accountId: { in: accounts } } });
      await db.webProviderAccountPolicy.deleteMany({ where: { id: { in: accounts } } });
    }
  });
});
