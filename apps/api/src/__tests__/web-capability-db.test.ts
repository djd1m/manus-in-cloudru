import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@manusru/db';
import { createTaskWebCapability } from '../services/web-capability.js';

const db = new PrismaClient();
const accountId = `s5a-capability-${randomUUID()}`;
let userId: string;
let taskId: string;
const binding = { version: 1 as const, providerAccountId: accountId, policyRevision: 'test-v1',
  bundleDigest: 'a'.repeat(64), configDigest: 'b'.repeat(64), generation: randomUUID() };

describe.skipIf(process.env.RUN_DB_TESTS !== '1')('owned host capability with real PostgreSQL', () => {
  beforeAll(async () => {
    await db.$connect();
    await db.webProviderAccountPolicy.create({ data: { id: accountId, revision: 'test-v1', enabled: true, searchCap: 1, fetchCap: 1 } });
    const user = await db.user.create({ data: { email: `${randomUUID()}@test.example`, name: 'Web capability fixture' } });
    userId = user.id;
    const task = await db.task.create({ data: { userId, inputText: 'fixture', status: 'executing', purpose: 'user',
      executionDeadlineAt: new Date(Date.now() + 60_000), executionSnapshot: { runtimeId: 'claude', web: binding } } });
    taskId = task.id;
  });
  afterAll(async () => {
    if (taskId) await db.task.deleteMany({ where: { id: taskId } });
    if (userId) await db.user.deleteMany({ where: { id: userId } });
    await db.webRequestReceipt.deleteMany({ where: { accountId } });
    await db.webProviderAccountPolicy.deleteMany({ where: { id: accountId } });
    await db.$disconnect();
  });

  test('invalid, forged and over-quota requests never reach provider; same ID cannot replay', async () => {
    const transport = vi.fn(async () => Response.json({ query: 'fixture', total_results: 1, page: 1,
      results: [{ position: 1, site_name: 'Fixture', url: 'https://example.com/', title: 'Fixture', snippet: 'source' }] }));
    const host = createTaskWebCapability(db, { taskId, ownerId: userId, binding, apiKey: 'synthetic-only', transport });
    expect(await host.call({ id: randomUUID(), tool: 'search', args: { query: '', fetch: true } })).toMatchObject({ error: 'invalid_arguments' });
    expect(transport).toHaveBeenCalledTimes(0);
    const forged = createTaskWebCapability(db, { taskId, ownerId: randomUUID(), binding, apiKey: 'synthetic-only', transport });
    expect(await forged.call({ id: randomUUID(), tool: 'search', args: { query: 'fixture' } })).toMatchObject({ error: 'stale_task' });
    expect(transport).toHaveBeenCalledTimes(0);
    const requestId = randomUUID();
    const first = await host.call({ id: requestId, tool: 'search', args: { query: 'fixture' } });
    expect(first).toHaveProperty('results');
    expect(transport).toHaveBeenCalledTimes(1);
    const duplicate = await host.call({ id: requestId, tool: 'search', args: { query: 'fixture' } });
    expect(duplicate).toMatchObject({ error: 'outcome_unavailable', metadata: { cachedContent: false,
      sourceUrls: ['https://example.com/'] } });
    expect(transport).toHaveBeenCalledTimes(1);
    expect(await host.call({ id: randomUUID(), tool: 'search', args: { query: 'another' } })).toMatchObject({ error: 'quota_exhausted' });
    expect(transport).toHaveBeenCalledTimes(1);
    await db.task.update({ where: { id: taskId }, data: { status: 'interrupted', cancelRequestedAt: new Date() } });
    expect(await host.call({ id: randomUUID(), tool: 'fetch_content', args: { urls: ['https://example.com/'] } })).toMatchObject({ error: 'stale_task' });
    expect(transport).toHaveBeenCalledTimes(1);
    host.revoke();
  });
});
