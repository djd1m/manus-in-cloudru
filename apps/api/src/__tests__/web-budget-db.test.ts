import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@manusru/db';
import { reserveWebRequest, settleWebRequest } from '../services/web-budget.js';

const db = new PrismaClient();
const accountId = `s5a-test-${randomUUID()}`;
const owners: string[] = [];
const tasks: string[] = [];
const binding = (generation = randomUUID()) => ({ version: 1 as const, providerAccountId: accountId,
  policyRevision: 'test-v1', bundleDigest: 'a'.repeat(64), configDigest: 'b'.repeat(64), generation });
async function ownedTask() {
  const user = await db.user.create({ data: { email: `${randomUUID()}@test.example`, name: 'Web budget fixture' } });
  owners.push(user.id);
  const web = binding();
  const task = await db.task.create({ data: { userId: user.id, inputText: 'test', status: 'executing',
    executionDeadlineAt: new Date(Date.now() + 60_000), executionSnapshot: { runtimeId: 'claude', web } } });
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
});
