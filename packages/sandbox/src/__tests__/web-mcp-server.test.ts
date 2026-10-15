import { afterEach, expect, test } from 'vitest';
import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

let child: ChildProcessWithoutNullStreams | undefined;
afterEach(async () => { child?.kill('SIGKILL'); child = undefined; });

test('bundled guest speaks maintained MCP and relays exactly two tools', async () => {
  const nonce = 'a'.repeat(48);
  const asset = fileURLToPath(new URL('../../dist/assets/web-mcp-server.cjs', import.meta.url));
  child = spawn(process.execPath, [asset], { cwd: '/tmp', env: { ...process.env, MANUS_WEB_NONCE: nonce } });
  let pending = '';
  let resolveReady!: () => void;
  const ready = new Promise<void>((resolve) => { resolveReady = resolve; });
  const called: string[] = [];
  child.stdout.on('data', (chunk: Buffer) => {
    pending += chunk.toString();
    for (;;) {
      const i = pending.indexOf('\n'); if (i < 0) break;
      const line = pending.slice(0, i); pending = pending.slice(i + 1);
      const frame = JSON.parse(line) as { ready?: boolean; version: number; nonce: string; id?: string; tool?: string };
      if (frame.ready) { resolveReady(); continue; }
      called.push(frame.tool!);
      child!.stdin.write(JSON.stringify({ version: 1, nonce, id: frame.id, result: { results: [{ url: 'https://example.com/', text: 'source' }] } }) + '\n');
    }
  });
  await ready;
  const client = new Client({ name: 's5a-test', version: '1' });
  const transport = new StreamableHTTPClientTransport(new URL('http://127.0.0.1:8765/mcp'));
  try {
    await client.connect(transport);
    const listed = await client.listTools();
    expect(listed.tools.map((tool) => tool.name).sort()).toEqual(['fetch_content', 'search']);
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

test('guest consumes a valid reply after a stale reply coalesced in one stdin write', async () => {
  const nonce = 'c'.repeat(48);
  const port = 8767;
  const asset = fileURLToPath(new URL('../../dist/assets/web-mcp-server.cjs', import.meta.url));
  child = spawn(process.execPath, [asset], { cwd: '/tmp', env: { ...process.env,
    MANUS_WEB_NONCE: nonce, MANUS_WEB_PORT: String(port) } });
  let pending = '';
  let resolveReady!: () => void;
  const ready = new Promise<void>((resolve) => { resolveReady = resolve; });
  child.stdout.on('data', (chunk: Buffer) => {
    pending += chunk.toString();
    for (;;) {
      const newline = pending.indexOf('\n'); if (newline < 0) break;
      const frame = JSON.parse(pending.slice(0, newline)) as { ready?: boolean; id?: string; tool?: string };
      pending = pending.slice(newline + 1);
      if (frame.ready) { resolveReady(); continue; }
      if (frame.tool === 'search') {
        child!.stdin.write(JSON.stringify({ version: 1, nonce, id: randomUUID(), result: { stale: true } }) + '\n'
          + JSON.stringify({ version: 1, nonce, id: frame.id, result: { results: [{ url: 'https://example.com/' }] } }) + '\n');
      }
    }
  });
  await ready;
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
  const port = 8766;
  const asset = fileURLToPath(new URL('../../dist/assets/web-mcp-server.cjs', import.meta.url));
  child = spawn(process.execPath, [asset], { cwd: '/tmp', env: { ...process.env,
    MANUS_WEB_NONCE: nonce, MANUS_WEB_PORT: String(port) } });
  child.stdin.on('error', () => {});
  let ready!: () => void;
  const started = new Promise<void>((resolve) => { ready = resolve; });
  child.stdout.on('data', (chunk: Buffer) => {
    const value = chunk.toString();
    if (value.includes('"ready":true')) { ready(); return; }
    if (value.includes('"tool":"search"')) {
      if (kind === 'complete') child!.stdin.write('x'.repeat(270_000) + '\n');
      else if (kind === 'split') { child!.stdin.write('x'.repeat(150_000)); child!.stdin.write('y'.repeat(120_000) + '\n'); }
      else { child!.stdin.write('x'.repeat(150_000)); child!.stdin.write('y'.repeat(120_000)); }
    }
  });
  await started;
  const client = new Client({ name: 'oversize-stdin-test', version: '1' });
  try {
    await client.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${port}/mcp`)));
    const exited = new Promise<number | null>((resolve) => child!.once('exit', (code) => resolve(code)));
    void client.callTool({ name: 'search', arguments: { query: 'source' } }).catch(() => {});
    expect(await exited).toBe(1);
  } finally { await client.close().catch(() => {}); }
});
