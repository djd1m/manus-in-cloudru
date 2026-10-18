import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { createHash, randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PrismaClient } from '@manusru/db';
import { createTaskWebCapability } from '../services/web-capability.js';
import { webSnapshot } from './web-snapshot-fixture.js';
import { webMcpAssetBytes, webMcpAssetDigest, webMcpConfigDigest } from '@manusru/sandbox';
import { getWebAvailability } from '../services/web-policy.js';
import { ExecutionSnapshotSchema } from '@manusru/shared';

const db = new PrismaClient();
const accountId = `s5a-capability-${randomUUID()}`;
let userId: string;
let taskId: string;
const binding = { version: 1 as const, providerAccountId: accountId, policyRevision: 'test-v1',
  bundleDigest: webMcpAssetDigest(), configDigest: webMcpConfigDigest(), generation: randomUUID() };

describe.skipIf(process.env.RUN_DB_TESTS !== '1')('owned host capability with real PostgreSQL', () => {
  beforeAll(async () => {
    await db.$connect();
    await db.webProviderAccountPolicy.create({ data: { id: accountId, revision: 'test-v1', enabled: true, searchCap: 1, fetchCap: 1 } });
    const user = await db.user.create({ data: { email: `${randomUUID()}@test.example`, name: 'Web capability fixture' } });
    userId = user.id;
    const task = await db.task.create({ data: { userId, inputText: 'fixture', status: 'executing', purpose: 'user',
      executionDeadlineAt: new Date(Date.now() + 60_000), executionSnapshot: webSnapshot('claude', binding) } });
    taskId = task.id;
  });
  afterAll(async () => {
    if (taskId) await db.task.deleteMany({ where: { id: taskId } });
    if (userId) await db.user.deleteMany({ where: { id: userId } });
    await db.webRequestReceipt.deleteMany({ where: { accountId } });
    await db.webProviderAccountPolicy.deleteMany({ where: { id: accountId } });
    await db.$disconnect();
  });
  test('independently rejects operator and account-disabled web policy', async () => {
    const policy = { enabled: true, accountId, revision: 'test-v1', apiKey: 'host-only-sentinel', searchCap: 1, fetchCap: 1 };
    for (const runtimeId of ['claude', 'codex', 'opencode', 'hermes'] as const) {
      const asset = runtimeId === 'hermes' ? webSnapshot('hermes', { ...binding,
        runtimeId: 'hermes', configDigest: webMcpConfigDigest('hermes') }).asset : undefined;
      expect(await getWebAvailability(db, runtimeId, { ...policy, enabled: false }, asset)).toMatchObject({ available: false });
      await db.webProviderAccountPolicy.update({ where: { id: accountId }, data: { enabled: false } });
      expect(await getWebAvailability(db, runtimeId, policy, asset)).toMatchObject({ available: false });
      await db.webProviderAccountPolicy.update({ where: { id: accountId }, data: { enabled: true } });
      expect(await getWebAvailability(db, runtimeId, policy, asset)).toMatchObject({ available: true });
    }
  });

  test('projects missing, stale and exhausted policy for all four runtimes', async () => {
    const policy = { enabled: true, accountId, revision: 'test-v1', apiKey: 'host-only-sentinel', searchCap: 1, fetchCap: 1 };
    for (const runtimeId of ['claude', 'codex', 'opencode', 'hermes'] as const) {
      const asset = runtimeId === 'hermes' ? webSnapshot('hermes', { ...binding,
        runtimeId: 'hermes', configDigest: webMcpConfigDigest('hermes') }).asset : undefined;
      expect(await getWebAvailability(db, runtimeId, { ...policy, enabled: false }, asset)).toMatchObject({ available: false });
      expect(await getWebAvailability(db, runtimeId, { ...policy, accountId: undefined }, asset)).toMatchObject({ available: false });
      expect(await getWebAvailability(db, runtimeId, { ...policy, revision: 'stale' }, asset)).toMatchObject({ available: false });
      await db.webProviderAccountPolicy.update({ where: { id: accountId }, data: { enabled: false } });
      expect(await getWebAvailability(db, runtimeId, policy, asset)).toMatchObject({ available: false });
      await db.webProviderAccountPolicy.update({ where: { id: accountId }, data: { enabled: true, searchCap: 0 } });
      expect(await getWebAvailability(db, runtimeId, policy, asset)).toMatchObject({ available: false });
      await db.webProviderAccountPolicy.update({ where: { id: accountId }, data: { searchCap: 1 } });
      expect(await getWebAvailability(db, runtimeId, policy, asset)).toMatchObject({ available: true });
    }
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

  test('rejects nonstandard port before web reservation', async () => {
    const transport = vi.fn();
    const before = await db.webRequestReceipt.count({ where: { accountId } });
    const host = createTaskWebCapability(db, { taskId, ownerId: userId, binding, apiKey: 'synthetic-only', transport });
    expect(await host.call({ id: randomUUID(), tool: 'fetch_content', args: { urls: ['https://example.org:444/'] } }))
      .toEqual({ error: 'invalid_arguments' });
    expect(await db.webRequestReceipt.count({ where: { accountId } })).toBe(before);
    expect(transport).not.toHaveBeenCalled();
    host.revoke();
  });

  test('rejects web authority for non-user runtime snapshots', async () => {
    const account = `s5b-non-user-${randomUUID()}`;
    const ids: string[] = [];
    const transport = vi.fn(async () => Response.json({ query: 'fixture', total_results: 1, page: 1,
      results: [{ position: 1, site_name: 'Fixture', url: 'https://example.org/', title: 'Fixture', snippet: 'source' }] }));
    try {
      await db.webProviderAccountPolicy.create({ data: { id: account, revision: 'v1', enabled: true, searchCap: 4, fetchCap: 4 } });
      for (const runtimeId of ['claude', 'codex', 'opencode', 'hermes'] as const) {
        const web = { ...binding, providerAccountId: account, policyRevision: 'v1', generation: randomUUID(),
          ...(runtimeId === 'claude' ? {} : { runtimeId }), configDigest: webMcpConfigDigest(runtimeId) };
        const userSnapshot = webSnapshot(runtimeId, web);
        expect(ExecutionSnapshotSchema.safeParse(userSnapshot).success).toBe(true);
        const probe = { ...userSnapshot, purpose: 'runtime_validation',
          ...(runtimeId === 'claude' ? { executionPlan: null } : { material: null }), nonce: 'a'.repeat(48) };
        expect(ExecutionSnapshotSchema.safeParse({ ...probe, web: undefined }).success).toBe(true);
        expect(ExecutionSnapshotSchema.safeParse(probe).success).toBe(false);
        const task = await db.task.create({ data: { userId, inputText: 'probe injection', purpose: 'runtime_validation',
          status: 'executing', executionDeadlineAt: new Date(Date.now() + 60_000), executionSnapshot: probe } });
        ids.push(task.id);
        const host = createTaskWebCapability(db, { taskId: task.id, ownerId: userId, binding: web,
          apiKey: 'host-only-sentinel', transport });
        expect(await host.call({ id: randomUUID(), tool: 'search', args: { query: 'fixture' } }))
          .toEqual({ error: 'stale_task' });
        host.revoke();
      }
      expect(await db.webRequestReceipt.count({ where: { accountId: account } })).toBe(0);
      expect(transport).not.toHaveBeenCalled();
    } finally {
      await db.task.deleteMany({ where: { id: { in: ids } } });
      await db.webRequestReceipt.deleteMany({ where: { accountId: account } });
      await db.webProviderAccountPolicy.delete({ where: { id: account } });
    }
  });

  test.each(['codex', 'hermes'] as const)('refuses captured v1 %s authority before reservation while fresh v2 dispatches once', async (runtimeId) => {
    const account = `s5b-${runtimeId}-digest-${randomUUID()}`;
    const oldDigest = createHash('sha256')
      .update(`mcp-http-loopback-v1:${runtimeId}:search:fetch_content:strict:deny-native`).digest('hex');
    const currentDigest = webMcpConfigDigest(runtimeId);
    expect(currentDigest).not.toBe(oldDigest);
    const oldWeb = { ...binding, runtimeId, providerAccountId: account,
      policyRevision: 'v1', configDigest: oldDigest, generation: randomUUID() };
    const freshWeb = { ...oldWeb, configDigest: currentDigest, generation: randomUUID() };
    const oldSnapshot = webSnapshot(runtimeId, oldWeb);
    const freshSnapshot = webSnapshot(runtimeId, freshWeb);
    expect(ExecutionSnapshotSchema.safeParse(oldSnapshot).success).toBe(true);
    expect(ExecutionSnapshotSchema.safeParse(freshSnapshot).success).toBe(true);
    expect(freshSnapshot.web.configDigest).toBe(currentDigest);
    const transport = vi.fn(async () => Response.json({ query: 'fixture', total_results: 1, page: 1,
      results: [{ position: 1, site_name: 'Fixture', url: 'https://example.org/', title: 'Fixture', snippet: 'source' }] }));
    const ids: string[] = [];
    let oldHost: ReturnType<typeof createTaskWebCapability> | undefined;
    let freshHost: ReturnType<typeof createTaskWebCapability> | undefined;
    try {
      await db.webProviderAccountPolicy.create({ data: { id: account, revision: 'v1', enabled: true,
        searchCap: 3, fetchCap: 1 } });
      for (const snapshot of [oldSnapshot, freshSnapshot]) {
        const task = await db.task.create({ data: { userId, inputText: 'owned Codex web', purpose: 'user',
          status: 'executing', executionDeadlineAt: new Date(Date.now() + 60_000), executionSnapshot: snapshot } });
        ids.push(task.id);
      }
      const storedOld = await db.task.findUniqueOrThrow({ where: { id: ids[0]! }, select: { executionSnapshot: true } });
      expect(ExecutionSnapshotSchema.parse(storedOld.executionSnapshot)).toMatchObject({ web: oldWeb });
      const storedFresh = await db.task.findUniqueOrThrow({ where: { id: ids[1]! }, select: { executionSnapshot: true } });
      expect(ExecutionSnapshotSchema.parse(storedFresh.executionSnapshot)).toMatchObject({ web: freshWeb });
      const historicalId = randomUUID();
      await db.webRequestReceipt.create({ data: { id: historicalId, taskId: ids[0]!, accountId: account,
        generation: oldWeb.generation, requestId: randomUUID(), tool: 'search',
        argumentDigest: 'a'.repeat(64), searchUnits: 1, fetchUnits: 0, status: 'completed' } });
      const historical = await db.webRequestReceipt.findUniqueOrThrow({ where: { id: historicalId } });
      oldHost = createTaskWebCapability(db, { taskId: ids[0]!, ownerId: userId, binding: oldWeb,
        apiKey: 'host-only-test-sentinel', transport });
      expect(await oldHost.call({ id: randomUUID(), tool: 'search', args: { query: 'fixture' } }))
        .toEqual({ error: 'stale_task' });
      expect(transport).not.toHaveBeenCalled();
      expect(await db.webRequestReceipt.findMany({ where: { accountId: account } })).toEqual([historical]);
      expect((await db.webRequestReceipt.aggregate({ where: { accountId: account },
        _sum: { searchUnits: true, fetchUnits: true } }))._sum).toMatchObject({ searchUnits: 1, fetchUnits: 0 });
      freshHost = createTaskWebCapability(db, { taskId: ids[1]!, ownerId: userId, binding: freshWeb,
        apiKey: 'host-only-test-sentinel', transport });
      expect(await freshHost.call({ id: randomUUID(), tool: 'search', args: { query: 'fixture' } }))
        .toHaveProperty('results');
      expect(transport).toHaveBeenCalledOnce();
      const receipts = await db.webRequestReceipt.findMany({ where: { accountId: account }, orderBy: { id: 'asc' } });
      expect(receipts).toHaveLength(2);
      expect(receipts).toContainEqual(historical);
      expect(receipts).toContainEqual(expect.objectContaining({ taskId: ids[1], status: 'completed',
        generation: freshWeb.generation, searchUnits: 1, fetchUnits: 0 }));
      expect((await db.webRequestReceipt.aggregate({ where: { accountId: account },
        _sum: { searchUnits: true, fetchUnits: true } }))._sum).toMatchObject({ searchUnits: 2, fetchUnits: 0 });
    } finally {
      oldHost?.revoke(); freshHost?.revoke();
      await db.task.deleteMany({ where: { id: { in: ids } } });
      await db.webRequestReceipt.deleteMany({ where: { accountId: account } });
      await db.webProviderAccountPolicy.deleteMany({ where: { id: account } });
    }
  });

  test.each(['claude', 'codex', 'opencode', 'hermes'] as const)(
    'enforces %s provider account and MCP asset identity before dispatch', async (runtimeId) => {
    const account = `s5b-authority-${randomUUID()}`;
    const alternate = `s5b-authority-other-${randomUUID()}`;
    const web = { ...binding, ...(runtimeId === 'claude' ? {} : { runtimeId }), providerAccountId: account,
      policyRevision: 'v1', configDigest: webMcpConfigDigest(runtimeId), generation: randomUUID() };
    const task = await db.task.create({ data: { userId, inputText: 'authority', purpose: 'user', status: 'executing',
      executionDeadlineAt: new Date(Date.now() + 60_000), executionSnapshot: webSnapshot(runtimeId, web) } });
    const transport = vi.fn(async () => Response.json({ query: 'fixture', total_results: 1, page: 1,
      results: [{ position: 1, site_name: 'Fixture', url: 'https://example.org/', title: 'Fixture', snippet: 'source' }] }));
    try {
      await db.webProviderAccountPolicy.createMany({ data: [account, alternate].map((id) => ({ id, revision: 'v1',
        enabled: true, searchCap: 2, fetchCap: 2 })) });
      const invoke = async (candidate: typeof web) => {
        const host = createTaskWebCapability(db, { taskId: task.id, ownerId: userId, binding: candidate,
          apiKey: 'host-only-sentinel', transport });
        try { return await host.call({ id: randomUUID(), tool: 'search', args: { query: 'fixture' } }); }
        finally { host.revoke(); }
      };
      expect(await invoke({ ...web, providerAccountId: alternate })).toEqual({ error: 'stale_task' });
      expect(await invoke({ ...web, bundleDigest: 'a'.repeat(64) })).toEqual({ error: 'stale_task' });
      expect(await db.webRequestReceipt.count({ where: { taskId: task.id } })).toBe(0);
      expect(transport).not.toHaveBeenCalled();
      expect(await invoke(web)).toHaveProperty('results');
      expect(await db.webRequestReceipt.count({ where: { taskId: task.id } })).toBe(1);
      expect(await db.webRequestReceipt.count({ where: { accountId: alternate } })).toBe(0);
      expect(transport).toHaveBeenCalledOnce();
    } finally {
      await db.task.delete({ where: { id: task.id } });
      await db.webRequestReceipt.deleteMany({ where: { accountId: { in: [account, alternate] } } });
      await db.webProviderAccountPolicy.deleteMany({ where: { id: { in: [account, alternate] } } });
    }
  });

  test.each((['claude', 'codex', 'opencode', 'hermes'] as const).flatMap((runtimeId) =>
    [1, 2].map((allowance) => ({ runtimeId, allowance }))))(
    'accounts repeated native JSON-RPC ID through fresh $runtimeId callback UUIDs with allowance $allowance',
    async ({ runtimeId, allowance }) => {
    const account = `s5b-native-id-${randomUUID()}`;
    const web = { ...binding, ...(runtimeId === 'claude' ? {} : { runtimeId }), providerAccountId: account,
      policyRevision: 'v1', configDigest: webMcpConfigDigest(runtimeId), generation: randomUUID() };
    const task = await db.task.create({ data: { userId, inputText: 'native ID replay', purpose: 'user', status: 'executing',
      executionDeadlineAt: new Date(Date.now() + 60_000), executionSnapshot: webSnapshot(runtimeId, web) } });
    const scratch = await mkdtemp(join(tmpdir(), 's5b-native-id-'));
    const assetPath = join(scratch, 'web-mcp-server.cjs');
    await writeFile(assetPath, webMcpAssetBytes());
    await db.webProviderAccountPolicy.create({ data: { id: account, revision: 'v1', enabled: true,
      searchCap: allowance, fetchCap: 1 } });
    const nonce = 'a'.repeat(48);
    const port = 45000 + Math.floor(Math.random() * 1000);
    const child = spawn(process.execPath, [assetPath], { env: { ...process.env,
      MANUS_WEB_NONCE: nonce, MANUS_WEB_PORT: String(port) } });
    const transport = vi.fn(async () => Response.json({ query: 'fixture', total_results: 1, page: 1,
      results: [{ position: 1, site_name: 'Fixture', url: 'https://example.org/', title: 'Fixture', snippet: 'source' }] }));
    const host = createTaskWebCapability(db, { taskId: task.id, ownerId: userId, binding: web,
      apiKey: 'host-only-native-id-sentinel', transport });
    let ready!: () => void; let fail!: (error: Error) => void;
    const started = new Promise<void>((resolve, reject) => { ready = resolve; fail = reject; });
    let pending = ''; const callbacks: string[] = [];
    child.stdout.on('data', (chunk: Buffer) => {
      pending += chunk.toString('utf8');
      for (;;) {
        const end = pending.indexOf('\n'); if (end < 0) break;
        const frame = JSON.parse(pending.slice(0, end)) as { ready?: boolean; id?: string; tool?: string; args?: unknown };
        pending = pending.slice(end + 1);
        if (frame.ready) { ready(); continue; }
        callbacks.push(frame.id!);
        void host.call({ id: frame.id!, tool: frame.tool!, args: frame.args }).then((result) => {
          child.stdin.write(JSON.stringify({ version: 1, nonce, id: frame.id, result }) + '\n');
        }, fail);
      }
    });
    child.once('error', fail);
    try {
      await Promise.race([started, new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Local MCP startup timeout')), 5000))]);
      const invoke = () => fetch(`http://127.0.0.1:${port}/mcp`, { method: 'POST', headers: {
        'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2025-06-18',
      }, body: JSON.stringify({ jsonrpc: '2.0', id: 'same-native-id', method: 'tools/call',
        params: { name: 'search', arguments: { query: 'fixture' } } }) });
      expect((await invoke()).status).toBe(200);
      expect((await invoke()).status).toBe(200);
      expect(callbacks).toHaveLength(2);
      expect(callbacks[0]).not.toBe(callbacks[1]);
      expect(transport).toHaveBeenCalledTimes(allowance);
      expect(await db.webRequestReceipt.count({ where: { accountId: account } })).toBe(allowance);
    } finally {
      host.revoke(); child.kill('SIGKILL');
      await db.task.delete({ where: { id: task.id } });
      await db.webRequestReceipt.deleteMany({ where: { accountId: account } });
      await db.webProviderAccountPolicy.delete({ where: { id: account } });
      await rm(scratch, { recursive: true, force: true });
    }
  });
});
