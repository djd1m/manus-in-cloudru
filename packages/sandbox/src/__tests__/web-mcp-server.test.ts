import { afterEach, expect, test } from 'vitest';
import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

let child: ChildProcessWithoutNullStreams | undefined;
let auditRoot: string | undefined;
afterEach(async () => {
  if (child) {
    const running = child.exitCode === null && child.signalCode === null;
    if (running) {
      const exited = new Promise<void>((resolve) => child!.once('exit', () => resolve()));
      child.kill('SIGKILL');
      await exited;
    }
    child = undefined;
  }
  if (auditRoot) await rm(auditRoot, { recursive: true, force: true }); auditRoot = undefined; });

async function unusedLoopbackPort(): Promise<number> {
  const server = createServer();
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address();
  if (!address || typeof address === 'string' || address.port < 1024) throw new Error('No usable loopback port');
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  return address.port;
}

type GuestFrame = { ready?: boolean; id?: string; tool?: string };
function waitForReady(proc: ChildProcessWithoutNullStreams, onFrame: (frame: GuestFrame) => void = () => {}): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    let ready = false;
    let pending = '';
    const fail = (reason: Error) => { if (!ready) { reject(reason); proc.kill('SIGKILL'); } };
    proc.on('error', fail);
    proc.on('exit', (code, signal) => fail(new Error(`MCP guest exited before ready: ${code ?? signal}`)));
    proc.stdout.on('data', (chunk: Buffer) => {
      pending += chunk.toString();
      for (;;) {
        const newline = pending.indexOf('\n');
        if (newline < 0) break;
        const line = pending.slice(0, newline);
        pending = pending.slice(newline + 1);
        try {
          const frame = JSON.parse(line) as GuestFrame;
          if (frame.ready) { ready = true; resolve(); }
          else onFrame(frame);
        } catch (error) { fail(error instanceof Error ? error : new Error('Invalid guest frame')); }
      }
    });
  });
}

test('guest startup failure rejects readiness when the child exits', async () => {
  child = spawn(process.execPath, [join(tmpdir(), `missing-mcp-server-${randomUUID()}.cjs`)], { cwd: '/tmp' });
  await expect(waitForReady(child)).rejects.toThrow('MCP guest exited before ready');
});

test('accounts native reexecution as fresh relay callbacks', async () => {
  const nonce = 'd'.repeat(48);
  const port = await unusedLoopbackPort();
  const asset = fileURLToPath(new URL('../../dist/assets/web-mcp-server.cjs', import.meta.url));
  child = spawn(process.execPath, [asset], { cwd: '/tmp', env: { ...process.env, MANUS_WEB_NONCE: nonce, MANUS_WEB_PORT: String(port) } });
  const callbacks: string[] = [];
  await waitForReady(child, (frame) => {
    callbacks.push(frame.id!);
    child!.stdin.write(JSON.stringify({ version: 1, nonce, id: frame.id, result: { results: [{ url: 'https://example.org/' }] } }) + '\n');
  });
  const invoke = () => fetch(`http://127.0.0.1:${port}/mcp`, { method: 'POST', headers: {
    'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2025-06-18',
  }, body: JSON.stringify({ jsonrpc: '2.0', id: 'same-native-id', method: 'tools/call',
    params: { name: 'search', arguments: { query: 'fixture' } } }) });
  const first = await invoke(); const second = await invoke();
  expect(first.status).toBe(200); expect(second.status).toBe(200);
  expect(callbacks).toHaveLength(2);
  expect(callbacks[0]).not.toBe(callbacks[1]);
});

test('bundled guest speaks maintained MCP and relays exactly two tools', async () => {
  const nonce = 'a'.repeat(48);
  const port = await unusedLoopbackPort();
  const asset = fileURLToPath(new URL('../../dist/assets/web-mcp-server.cjs', import.meta.url));
  auditRoot = await mkdtemp(join(tmpdir(), 's5b-server-audit-'));
  child = spawn(process.execPath, [asset], { cwd: '/tmp', env: { ...process.env, TMPDIR: auditRoot,
    MANUS_WEB_NONCE: nonce, MANUS_WEB_PORT: String(port) } });
  const called: string[] = [];
  await waitForReady(child, (frame) => {
    called.push(frame.tool!);
    child!.stdin.write(JSON.stringify({ version: 1, nonce, id: frame.id, result: { results: [{ url: 'https://example.com/', text: 'source' }] } }) + '\n');
  });
  const client = new Client({ name: 's5a-test', version: '1' });
  const transport = new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${port}/mcp`));
  try {
    await client.connect(transport);
    const listed = await client.listTools();
    expect(listed.tools.map((tool) => tool.name).sort()).toEqual(['fetch_content', 'search']);
    let evidence: { version?: number; scope?: string; state?: string; records?: Array<{ method: string; id?: unknown;
      result: { tools?: Array<{ name: string }>; capabilities?: unknown } }> } | undefined;
    for (let attempt = 0; attempt < 30; attempt++) {
      const dirs = (await readdir(auditRoot)).filter((name) => name.startsWith('manus-mcp-protocol-'));
      expect(dirs).toHaveLength(1);
      evidence = JSON.parse(await readFile(join(auditRoot, dirs[0]!, 'audit.json'), 'utf8'));
      if (evidence?.state === 'complete') break;
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    expect(evidence?.state).toBe('complete');
    expect(evidence?.scope).toBe('first-completed-handshake');
    expect(evidence?.records?.map((record) => record.method)).toEqual(['initialize', 'tools/list']);
    expect(evidence?.records?.[0]?.result.capabilities).toHaveProperty('tools');
    expect(evidence?.records?.[1]?.result.tools?.map((tool) => tool.name).sort()).toEqual(['fetch_content', 'search']);
    expect(JSON.stringify(evidence)).not.toContain(nonce);
    const search = await client.callTool({ name: 'search', arguments: { query: 'example' } });
    expect(JSON.stringify(search)).toContain('https://example.com/');
    const fetch = await client.callTool({ name: 'fetch_content', arguments: { urls: ['https://example.com/'] } });
    expect(JSON.stringify(fetch)).toContain('source');
    expect(called).toEqual(['search', 'fetch_content']);
    expect((await client.callTool({ name: 'search', arguments: { query: 'x', fetch: true } })).isError).toBe(true);
    expect(called).toEqual(['search', 'fetch_content']);
    expect((await client.callTool({ name: 'browser', arguments: {} })).isError).toBe(true);
  } finally { await client.close(); }
});

test('unwritable audit leaves the bundled MCP server serving normal requests', async () => {
  auditRoot = await mkdtemp(join(tmpdir(), 's5b-server-audit-failure-'));
  const nonce = 'e'.repeat(48); const port = await unusedLoopbackPort();
  const asset = fileURLToPath(new URL('../../dist/assets/web-mcp-server.cjs', import.meta.url));
  child = spawn(process.execPath, [asset], { cwd: '/tmp', env: { ...process.env, TMPDIR: auditRoot,
    MANUS_WEB_NONCE: nonce, MANUS_WEB_PORT: String(port) } });
  await waitForReady(child);
  const client = new Client({ name: 'audit-failure-test', version: '1' });
  try {
    await client.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${port}/mcp`)));
    // The initialize reply has completed, but publication cannot happen before
    // the observed catalog reply. Remove the private directory first.
    const dirs = (await readdir(auditRoot)).filter((name) => name.startsWith('manus-mcp-protocol-'));
    expect(dirs).toHaveLength(1);
    const dir = join(auditRoot, dirs[0]!);
    expect(JSON.parse(await readFile(join(dir, 'audit.json'), 'utf8')).state).toBe('pending');
    await rm(dir, { recursive: true, force: true });
    const response = await fetch(`http://127.0.0.1:${port}/mcp`, { method: 'POST', headers: {
      'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2025-06-18',
    }, body: JSON.stringify({ jsonrpc: '2.0', id: 'late-catalog', method: 'tools/list' }) });
    expect(response.status).toBe(200);
    expect((await response.text())).toContain('fetch_content');
    expect((await client.listTools()).tools.map((tool) => tool.name).sort()).toEqual(['fetch_content', 'search']);
    expect((await client.callTool({ name: 'browser', arguments: {} })).isError).toBe(true);
    expect(child.exitCode).toBeNull();
  } finally { child.kill('SIGKILL'); await client.close().catch(() => {}); }
});

test('audit creation failure leaves the bundled MCP server serving its catalog', async () => {
  auditRoot = await mkdtemp(join(tmpdir(), 's5b-server-audit-init-failure-'));
  const nonce = 'f'.repeat(48); const port = await unusedLoopbackPort();
  const asset = fileURLToPath(new URL('../../dist/assets/web-mcp-server.cjs', import.meta.url));
  child = spawn(process.execPath, [asset], { cwd: '/tmp', env: { ...process.env,
    TMPDIR: join(auditRoot, 'missing'), MANUS_WEB_NONCE: nonce, MANUS_WEB_PORT: String(port) } });
  let stderr = '';
  child.stderr.on('data', (chunk: Buffer) => { stderr += chunk.toString(); });
  await waitForReady(child);
  const client = new Client({ name: 'audit-init-failure-test', version: '1' });
  try {
    await client.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${port}/mcp`)));
    expect((await client.listTools()).tools.map((tool) => tool.name).sort()).toEqual(['fetch_content', 'search']);
    expect((await client.callTool({ name: 'browser', arguments: {} })).isError).toBe(true);
    expect(child.exitCode).toBeNull();
    expect(stderr).toContain('mcp_protocol_audit_unusable:init_failed');
  } finally { child.kill('SIGKILL'); await client.close().catch(() => {}); }
});

test('guest consumes a valid reply after a stale reply coalesced in one stdin write', async () => {
  const nonce = 'c'.repeat(48);
  const port = await unusedLoopbackPort();
  const asset = fileURLToPath(new URL('../../dist/assets/web-mcp-server.cjs', import.meta.url));
  child = spawn(process.execPath, [asset], { cwd: '/tmp', env: { ...process.env,
    MANUS_WEB_NONCE: nonce, MANUS_WEB_PORT: String(port) } });
  await waitForReady(child, (frame) => {
    if (frame.tool === 'search') {
      child!.stdin.write(JSON.stringify({ version: 1, nonce, id: randomUUID(), result: { stale: true } }) + '\n'
        + JSON.stringify({ version: 1, nonce, id: frame.id, result: { results: [{ url: 'https://example.com/' }] } }) + '\n');
    }
  });
  const client = new Client({ name: 'coalesced-reply-test', version: '1' });
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    await client.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${port}/mcp`)));
    const result = await Promise.race([
      client.callTool({ name: 'search', arguments: { query: 'source' } }),
      new Promise<never>((_, reject) => { timeout = setTimeout(() => reject(new Error('valid coalesced reply was discarded')), 1500); }),
    ]);
    expect(JSON.stringify(result)).toContain('https://example.com/');
  } finally { if (timeout) clearTimeout(timeout); child.kill('SIGKILL'); await client.close().catch(() => {}); }
});

test.each(['unterminated', 'complete', 'split'])('guest rejects an oversized %s stdin reply before materializing it', async (kind) => {
  const nonce = 'b'.repeat(48);
  const port = await unusedLoopbackPort();
  const asset = fileURLToPath(new URL('../../dist/assets/web-mcp-server.cjs', import.meta.url));
  child = spawn(process.execPath, [asset], { cwd: '/tmp', env: { ...process.env,
    MANUS_WEB_NONCE: nonce, MANUS_WEB_PORT: String(port) } });
  child.stdin.on('error', () => {});
  await waitForReady(child, (frame) => {
    if (frame.tool === 'search') {
      if (kind === 'complete') child!.stdin.write('x'.repeat(270_000) + '\n');
      else if (kind === 'split') { child!.stdin.write('x'.repeat(150_000)); child!.stdin.write('y'.repeat(120_000) + '\n'); }
      else { child!.stdin.write('x'.repeat(150_000)); child!.stdin.write('y'.repeat(120_000)); }
    }
  });
  const client = new Client({ name: 'oversize-stdin-test', version: '1' });
  try {
    await client.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${port}/mcp`)));
    const exited = new Promise<number | null>((resolve) => child!.once('exit', (code) => resolve(code)));
    void client.callTool({ name: 'search', arguments: { query: 'source' } }).catch(() => {});
    expect(await exited).toBe(1);
  } finally { await client.close().catch(() => {}); }
});
