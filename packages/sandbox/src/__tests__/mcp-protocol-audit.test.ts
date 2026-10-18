import { createServer, type Server } from 'node:http';
import { lstat, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { afterAll, afterEach, expect, test } from 'vitest';
import { build } from 'esbuild';

const moduleRoot = await mkdtemp(join(tmpdir(), 's5b-audit-module-'));
const modulePath = join(moduleRoot, 'audit.mjs');
await build({ entryPoints: [fileURLToPath(new URL('../../assets/mcp-protocol-audit.ts', import.meta.url))],
  outfile: modulePath, platform: 'node', format: 'esm', target: 'node20', bundle: true });
const { createMcpProtocolAudit, MCP_PROTOCOL_AUDIT_FILE, MCP_PROTOCOL_AUDIT_PREFIX } = await import(pathToFileURL(modulePath).href);
afterAll(async () => { await rm(moduleRoot, { recursive: true, force: true }); });

let server: Server | undefined;
let scratch: string | undefined;
afterEach(async () => { await new Promise<void>((resolve) => server?.close(() => resolve()) ?? resolve());
  server = undefined; if (scratch) await rm(scratch, { recursive: true, force: true }); scratch = undefined; });

async function fixture(reply: (method: string, id: unknown, res: import('node:http').ServerResponse) => void,
  decorate?: (response: import('node:http').ServerResponse) => void) {
  scratch = await mkdtemp(join(tmpdir(), 's5b-audit-test-'));
  const failures: string[] = [];
  const audit = await createMcpProtocolAudit({ directory: scratch, onFailure: (reason: string) => failures.push(reason) });
  server = createServer(async (req, res) => {
    let body = ''; for await (const part of req) body += part.toString();
    const request = JSON.parse(body) as { method: string; id?: unknown };
    decorate?.(res);
    audit.observe(request, res);
    reply(request.method, request.id, res);
  });
  await new Promise<void>((resolve) => server!.listen(0, '127.0.0.1', resolve));
  const address = server.address(); if (!address || typeof address === 'string') throw new Error('No port');
  const send = (method: string, id: unknown, params: unknown = {}) => fetch(`http://127.0.0.1:${address.port}`, {
    method: 'POST', body: JSON.stringify({ jsonrpc: '2.0', method, id, params }), headers: { 'content-type': 'application/json' },
  });
  const evidence = async () => { await audit.flush(); return JSON.parse(await readFile(audit.path, 'utf8')) as {
    version: number; state: string; records: Array<{ method: string; id?: unknown; result: unknown }>; failure?: string };
  };
  return { audit, send, evidence, failures };
}
const initialize = { protocolVersion: '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'manus-managed-web', version: '1' } };
const catalog = { tools: [{ name: 'search', inputSchema: { type: 'object' } },
  { name: 'fetch_content', inputSchema: { type: 'object' } }] };
const answer = (id: unknown, result: unknown) => JSON.stringify({ jsonrpc: '2.0', id, result });

test('records completed real HTTP split-write/end replies and preserves callbacks and exact wire bytes', async () => {
  let callbacks = 0; const returns: boolean[] = [];
  const f = await fixture((method, id, res) => {
    const wire = answer(id, method === 'initialize' ? initialize : catalog);
    res.writeHead(200, { 'content-type': 'application/json' });
    returns.push(res.write(Buffer.from(wire.slice(0, 18)), () => { callbacks++; }));
    returns.push(res.write(new Uint8Array(Buffer.from(wire.slice(18, 34)))));
    res.end(wire.slice(34), 'utf8', () => { callbacks++; });
  });
  const a = await f.send('initialize', 'native-1', { clientInfo: { secret: 'REQUEST-SECRET' } });
  const b = await f.send('tools/list', 2, { authorization: 'REQUEST-SECRET' });
  expect(await a.text()).toBe(answer('native-1', initialize));
  expect(await b.text()).toBe(answer(2, catalog));
  const data = await f.evidence();
  expect(data).toEqual({ version: 1, scope: 'first-completed-handshake', state: 'complete', records: [
    { method: 'initialize', id: 'native-1', status: 200, jsonrpc: '2.0', result: initialize },
    { method: 'tools/list', id: 2, status: 200, jsonrpc: '2.0', result: catalog },
  ] });
  expect(callbacks).toBe(4); expect(returns).toEqual([true, true, true, true]);
  expect(JSON.stringify(data)).not.toContain('REQUEST-SECRET');
  expect(await readdir(join(scratch!, (await readdir(scratch!))[0]!))).toEqual([MCP_PROTOCOL_AUDIT_FILE]);
  expect((await readdir(scratch!))[0]).toMatch(new RegExp(`^${MCP_PROTOCOL_AUDIT_PREFIX}`));
  const dirState = await lstat(join(f.audit.path, '..'));
  const fileState = await lstat(f.audit.path);
  expect(dirState.mode & 0o777).toBe(0o700);
  expect(fileState.mode & 0o777).toBe(0o600);
  expect(fileState.isFile()).toBe(true);
  if (process.getuid) { expect(dirState.uid).toBe(process.getuid()); expect(fileState.uid).toBe(process.getuid()); }
});

test('ignores tools/call payloads and permits an unpaired actual response ID without inventing a request ID', async () => {
  const f = await fixture((method, id, res) => {
    res.writeHead(200).end(answer(id ?? null, method === 'initialize' ? initialize : catalog));
  });
  await (await f.send('initialize', undefined, { clientInfo: { password: 'CLIENT-SECRET' } })).text();
  await (await f.send('tools/list', 'actual-list-id', { token: 'CLIENT-SECRET' })).text();
  await (await f.send('tools/call', 'native-call-id', { name: 'search', arguments: { query: 'PROVIDER-SECRET' } })).text();
  const data = await f.evidence();
  expect(data.state).toBe('complete');
  expect(data.records).toHaveLength(2);
  expect(data.records[0]).not.toHaveProperty('id');
  expect(data.records[1]?.id).toBe('actual-list-id');
  expect(JSON.stringify(data)).not.toMatch(/CLIENT-SECRET|PROVIDER-SECRET|native-call-id/);
});

test('observes Buffer end and write followed by end with no data', async () => {
  let completed = 0;
  const f = await fixture((method, id, res) => {
    const wire = Buffer.from(answer(id, method === 'initialize' ? initialize : catalog));
    res.writeHead(200);
    if (method === 'initialize') res.end(wire, 'utf8', () => { completed++; });
    else { res.write.call(res, wire, 'utf8', () => { completed++; }); res.end(); }
  });
  await (await f.send('initialize', 1)).text(); await (await f.send('tools/list', 2)).text();
  expect((await f.evidence()).state).toBe('complete');
  expect(completed).toBe(2);
});

test('end(callback) retains split writes and the exact response without treating callback as data', async () => {
  let callbacks = 0;
  const f = await fixture((method, id, res) => {
    const wire = answer(id, method === 'initialize' ? initialize : catalog);
    res.writeHead(200);
    res.write(wire.slice(0, 12), () => { callbacks++; });
    res.write(Buffer.from(wire.slice(12)));
    res.end(() => { callbacks++; });
  });
  expect(await (await f.send('initialize', 1)).text()).toBe(answer(1, initialize));
  expect(await (await f.send('tools/list', 2)).text()).toBe(answer(2, catalog));
  expect((await f.evidence()).state).toBe('complete');
  expect(callbacks).toBe(4);
});

test('preserves an underlying false write return while rejecting oversized evidence', async () => {
  let returned: boolean | undefined;
  const f = await fixture((_method, _id, res) => {
    res.writeHead(200);
    returned = res.write(Buffer.alloc(32 * 1024, 120));
    res.end();
  }, (res) => {
    const native = res.write;
    res.write = function (this: typeof res, ...args: Parameters<typeof res.write>) {
      native.apply(this, args); return false;
    } as typeof res.write;
  });
  await (await f.send('initialize', 1)).arrayBuffer();
  expect(returned).toBe(false);
  const data = await f.evidence();
  expect(data.state).toBe('unusable'); expect(data.failure).toBe('response_limit');
});

test.each(['status', 'mismatch', 'invalid', 'oversize', 'aborted'])('%s response before sealing cannot qualify', async (kind) => {
  let observed = 0;
  const f = await fixture((method, id, res) => {
    observed++;
    if (observed === 1) { res.writeHead(200).end(answer(id, initialize)); return; }
    if (kind === 'status') res.writeHead(503).end(answer(id, catalog));
    else if (kind === 'mismatch') res.writeHead(200).end(answer('foreign-id', catalog));
    else if (kind === 'invalid') res.writeHead(200).end('{invalid');
    else if (kind === 'oversize') res.writeHead(200).end('x'.repeat(17_000));
    else { res.writeHead(200).write('partial'); res.destroy(); }
  });
  await (await f.send('initialize', 1)).text();
  expect((await f.evidence()).state).toBe('pending');
  if (kind === 'aborted') await f.send('tools/list', 2).catch(() => {});
  else await (await f.send('tools/list', 2)).text();
  await new Promise(setImmediate);
  const data = await f.evidence();
  expect(data.state).toBe('unusable');
  expect(data.failure).toBe(kind === 'status' ? 'response_status' : kind === 'mismatch' ? 'response_mismatch'
    : kind === 'invalid' ? 'response_json' : kind === 'oversize' ? 'response_limit' : 'response_closed');
  expect(data.records).toEqual([]);
  expect(f.failures).toHaveLength(1);
});

test.each([
  { tools: [{ name: 'search' }] },
  { ...catalog, nextCursor: 'next-page' },
])('non-exact or paginated catalog cannot become complete: %j', async (result) => {
  const f = await fixture((method, id, res) => { res.writeHead(200).end(answer(id, method === 'initialize' ? initialize : result)); });
  await (await f.send('initialize', 1)).text(); await (await f.send('tools/list', 2)).text();
  const data = await f.evidence();
  expect(data.state).toBe('unusable'); expect(data.failure).toBe('catalog_shape');
  expect(data.records).toEqual([]);
});

test.each(['invalid-utf8', 'jsonrpc-error'])('%s payload is never persisted', async (kind) => {
  const f = await fixture((_method, id, res) => {
    res.writeHead(200).end(kind === 'invalid-utf8' ? Buffer.from([0xff])
      : JSON.stringify({ jsonrpc: '2.0', id, error: { message: 'REQUEST-SECRET' } }));
  });
  await (await f.send('initialize', 1)).arrayBuffer();
  expect((await f.evidence()).failure).toBe(kind === 'invalid-utf8' ? 'response_json' : 'response_mismatch');
  const raw = await readFile(f.audit.path, 'utf8');
  expect(raw).not.toContain('REQUEST-SECRET');
  expect(JSON.parse(raw).state).toBe('unusable');
});

test('a burst before the first handshake cannot publish stale success', async () => {
  const waiting: Array<{ id: unknown; res: import('node:http').ServerResponse }> = [];
  const f = await fixture((method, id, res) => {
    if (method === 'initialize') { res.writeHead(200).end(answer(id, initialize)); return; }
    waiting.push({ id, res });
    if (waiting.length === 20) for (const entry of waiting) entry.res.writeHead(200).end(answer(entry.id, catalog));
  });
  await (await f.send('initialize', 1)).text();
  await Promise.all(Array.from({ length: 20 }, (_, index) => f.send('tools/list', index + 3).then((res) => res.text())));
  const data = await f.evidence();
  expect(data.state).toBe('unusable');
  expect(['queue_limit', 'handshake_order']).toContain(data.failure);
  expect(data.records).toEqual([]);
  expect(f.failures).toHaveLength(1);
});

test('an in-flight preseal failure prevents an otherwise valid handshake from publishing', async () => {
  const waiting: Array<{ id: unknown; res: import('node:http').ServerResponse }> = [];
  const f = await fixture((method, id, res) => {
    if (method === 'initialize') { res.writeHead(200).end(answer(id, initialize)); return; }
    waiting.push({ id, res });
    if (waiting.length === 2) {
      waiting[0]!.res.writeHead(200).end(answer(waiting[0]!.id, catalog));
      waiting[1]!.res.writeHead(503).end(answer(waiting[1]!.id, catalog));
    }
  });
  await (await f.send('initialize', 1)).text();
  expect((await f.evidence()).state).toBe('pending');
  await Promise.all([f.send('tools/list', 2), f.send('tools/list', 3)]);
  const data = await f.evidence();
  expect(data.state).toBe('unusable');
  expect(data.records).toEqual([]);
  expect(data.failure).toBe('response_status');
});

test('private file refuses a symlink replacement without overwriting its target', async () => {
  const f = await fixture((method, id, res) => { res.writeHead(200).end(answer(id, method === 'initialize' ? initialize : catalog)); });
  const original = await readFile(f.audit.path, 'utf8');
  const target = join(scratch!, 'untouched'); await writeFile(target, 'owner file');
  await rm(f.audit.path); await symlink(target, f.audit.path);
  await (await f.send('initialize', 1)).text();
  await (await f.send('tools/list', 2)).text(); await f.audit.flush();
  expect(f.audit.unusable()).toBe(true);
  expect(f.failures).toEqual(['write_failed']);
  expect(await readFile(target, 'utf8')).toBe('owner file');
  expect(original).toContain('pending');
});

test('failed first publication leaves no qualifiable evidence and never stops HTTP', async () => {
  const f = await fixture((method, id, res) => { res.writeHead(200).end(answer(id, method === 'initialize' ? initialize : catalog)); });
  await (await f.send('initialize', 1)).text();
  expect((await f.evidence()).state).toBe('pending');
  await rm(join(f.audit.path, '..'), { recursive: true, force: true });
  expect(await (await f.send('tools/list', 2)).text()).toBe(answer(2, catalog));
  await f.audit.flush();
  await expect(readFile(f.audit.path, 'utf8')).rejects.toThrow();
  expect(f.audit.unusable()).toBe(true);
  expect(f.failures).toEqual(['write_failed']);
  expect(await (await f.send('tools/list', 3)).text()).toBe(answer(3, catalog));
});

test('a sealed first handshake remains immutable across later replies and failures', async () => {
  let requests = 0;
  const f = await fixture((method, id, res) => {
    requests++;
    res.writeHead(requests > 2 ? 503 : 200).end(answer(id, method === 'initialize' ? initialize : catalog));
  });
  await (await f.send('initialize', 1)).text(); await (await f.send('tools/list', 2)).text();
  await f.audit.flush();
  const first = await readFile(f.audit.path, 'utf8');
  await (await f.send('tools/list', 3)).text(); await (await f.send('initialize', 4)).text();
  await f.audit.flush();
  expect(await readFile(f.audit.path, 'utf8')).toBe(first);
  expect(f.failures).toEqual([]);
});

test.each([undefined, null, true, [], 'enabled'])('missing or malformed initialize tools capability %j is unusable', async (tools) => {
  const f = await fixture((method, id, res) => {
    const result = method === 'initialize'
      ? { ...initialize, capabilities: tools === undefined ? {} : { tools } } : catalog;
    res.writeHead(200).end(answer(id, result));
  });
  await (await f.send('initialize', 1)).text(); await (await f.send('tools/list', 2)).text();
  const data = await f.evidence();
  expect(data.state).toBe('unusable'); expect(data.failure).toBe('initialize_shape');
});
