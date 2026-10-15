import { afterEach, expect, test, vi } from 'vitest';
import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { startTaskMcpRelay } from '../mcp-relay.js';
import type { E2BSandbox, SandboxBackgroundHandle } from '../sandbox-manager.js';

let child: ChildProcessWithoutNullStreams | undefined;
afterEach(() => { child?.kill('SIGKILL'); child = undefined; });

test('fragmented real guest transport calls host once and returns protocol result', async () => {
  const calls: unknown[] = [];
  const host = { revoke: vi.fn(), call: vi.fn(async (frame: unknown) => {
    calls.push(frame); return { results: [{ url: 'https://example.com/', snippet: 'source' }] };
  }) };
  const sandbox: E2BSandbox = { files: { write: async (path, content) => writeFile(path, content), read: async () => '' },
    commands: { run: async () => ({ stdout: process.version, stderr: '', exitCode: 0 }),
      startBackground: async (_cmd, opts): Promise<SandboxBackgroundHandle> => {
        child = spawn(process.execPath, ['/tmp/manus-web-mcp-server.cjs'], { env: { ...process.env, ...opts.envs } });
        let retained = '';
        child.stdout.on('data', (data: Buffer) => {
          retained += data.toString();
          const chunk = data.toString();
          const middle = Math.floor(chunk.length / 2);
          opts.onStdout(chunk.slice(0, middle)); opts.onStdout(chunk.slice(middle));
        });
        child.stderr.on('data', (data: Buffer) => opts.onStderr(data.toString()));
        const processHandle = child;
        return { pid: processHandle.pid!, sendStdin: async (data) => { processHandle.stdin.write(data); },
          wait: () => new Promise((resolve) => processHandle.once('exit', resolve)),
          kill: async () => processHandle.kill('SIGKILL'),
          disconnect: async () => { processHandle.stdout.removeAllListeners('data'); processHandle.stderr.removeAllListeners('data'); expect(retained.length).toBeLessThan(8 * 1024 * 1024); } };
      } }, kill: async () => {} };
  const relay = await startTaskMcpRelay(sandbox, host, Date.now() + 10000);
  const config = JSON.parse(await (await import('node:fs/promises')).readFile(relay.configPath, 'utf8')) as { mcpServers: { manus_web: { url: string } } };
  const client = new Client({ name: 'relay-test', version: '1' });
  try {
    await client.connect(new StreamableHTTPClientTransport(new URL(config.mcpServers.manus_web.url)));
    expect((await client.listTools()).tools).toHaveLength(2);
    const result = await client.callTool({ name: 'search', arguments: { query: 'source' } });
    expect(JSON.stringify(result)).toContain('https://example.com/');
    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({ tool: 'search', args: { query: 'source' } });
  } finally { await client.close(); await relay.stop(); }
  expect(host.revoke).toHaveBeenCalledTimes(1);
});

test('output overflow before background start returns stops late handle', async () => {
  const kill = vi.fn(async () => true); const disconnect = vi.fn(async () => {});
  const sandbox: E2BSandbox = { files: { write: async () => {}, read: async () => '' },
    commands: { run: async () => ({ stdout: process.version, stderr: '', exitCode: 0 }),
      startBackground: async (_cmd, opts) => {
        opts.onStdout('x'.repeat(8 * 1024 * 1024 + 1));
        await new Promise((resolve) => setTimeout(resolve, 10));
        return { pid: 1, sendStdin: async () => {}, wait: async () => {}, kill, disconnect };
      } }, kill: async () => {} };
  const host = { revoke: vi.fn(), call: vi.fn(async () => ({})) };
  await expect(startTaskMcpRelay(sandbox, host, Date.now() + 3000)).rejects.toThrow();
  expect(host.revoke).toHaveBeenCalled();
  expect(kill).toHaveBeenCalled(); expect(disconnect).toHaveBeenCalled();
});

test.each(['complete', 'split', 'coalesced', 'non-object'])('rejects %s invalid stdout frame before parsing', async (kind) => {
  const host = { revoke: vi.fn(), call: vi.fn(async () => ({})) };
  const sandbox: E2BSandbox = { files: { write: async () => {}, read: async () => '' },
    commands: { run: async () => ({ stdout: process.version, stderr: '', exitCode: 0 }),
      startBackground: async (_cmd, opts) => {
        if (kind === 'complete') opts.onStdout('x'.repeat(20_000) + '\n');
        else if (kind === 'split') { opts.onStdout('x'.repeat(10_000)); opts.onStdout('y'.repeat(7000)); }
        else if (kind === 'coalesced') opts.onStdout(JSON.stringify({ version: 1, nonce: opts.envs!.MANUS_WEB_NONCE, ready: true })
          + '\n' + 'x'.repeat(20_000) + '\n');
        else opts.onStdout('null\n');
        return { pid: 1, sendStdin: async () => {}, wait: async () => {}, kill: async () => true, disconnect: async () => {} };
      } }, kill: async () => {} };
  await expect(startTaskMcpRelay(sandbox, host, Date.now() + 1000)).rejects.toThrow();
  expect(host.revoke).toHaveBeenCalledOnce();
  expect(host.call).not.toHaveBeenCalled();
});

test('one startup cutoff bounds combined preparation phases', async () => {
  const host = { revoke: vi.fn(), call: vi.fn(async () => ({})) };
  const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
  const sandbox: E2BSandbox = { files: { write: async () => { await delay(85); }, read: async () => '' },
    commands: { run: async () => { await delay(85); return { stdout: process.version, stderr: '', exitCode: 0 }; },
      startBackground: async () => { throw new Error('must not start'); } }, kill: async () => {} };
  await expect(startTaskMcpRelay(sandbox, host, Date.now() + 220)).rejects.toThrow();
  expect(host.revoke).not.toHaveBeenCalled();
});

test('late handle with stalled kill and disconnect never blocks startup failure', async () => {
  const kill = vi.fn(() => new Promise<boolean>(() => {}));
  const disconnect = vi.fn(() => new Promise<void>(() => {}));
  const host = { revoke: vi.fn(), call: vi.fn(async () => ({})) };
  const sandbox: E2BSandbox = { files: { write: async () => {}, read: async () => '' },
    commands: { run: async () => ({ stdout: process.version, stderr: '', exitCode: 0 }),
      startBackground: async (_cmd, opts) => {
        opts.onStdout('x'.repeat(20_000) + '\n');
        await new Promise((resolve) => setTimeout(resolve, 20));
        return { pid: 1, sendStdin: async () => {}, wait: async () => {}, kill, disconnect };
      } }, kill: async () => {} };
  const started = Date.now();
  await expect(startTaskMcpRelay(sandbox, host, Date.now() + 1000)).rejects.toThrow();
  expect(Date.now() - started).toBeLessThan(2300);
  await new Promise((resolve) => setTimeout(resolve, 40));
  expect(kill).toHaveBeenCalledOnce(); expect(disconnect).toHaveBeenCalledOnce();
});

test('stalled stdin write ends a ready relay and revokes host', async () => {
  const host = { revoke: vi.fn(), call: vi.fn(async () => ({ results: [] })) };
  let stdout!: (chunk: string) => void;
  let nonce = '';
  const sandbox: E2BSandbox = { files: { write: async () => {}, read: async () => '' },
    commands: { run: async () => ({ stdout: process.version, stderr: '', exitCode: 0 }),
      startBackground: async (_cmd, opts) => {
        stdout = opts.onStdout;
        const env = opts.envs!;
        nonce = env.MANUS_WEB_NONCE;
        stdout(JSON.stringify({ version: 1, nonce, ready: true }) + '\n');
        return { pid: 1, sendStdin: () => new Promise<void>(() => {}), wait: () => new Promise(() => {}),
          kill: async () => true, disconnect: async () => {} };
      } }, kill: async () => {} };
  const relay = await startTaskMcpRelay(sandbox, host, Date.now() + 5000);
  stdout(JSON.stringify({ version: 1, nonce, id: randomUUID(), tool: 'search', args: {} }) + '\n');
  await vi.waitFor(() => expect(relay.failed()).toBe(true), { timeout: 3000 });
  await relay.stop();
});

test('near-limit normalized response crosses the relay envelope without teardown', async () => {
  const result = { results: [{ text: 'x'.repeat(261_600) }] };
  const host = { revoke: vi.fn(), call: vi.fn(async () => result) };
  let stdout!: (chunk: string) => void;
  let nonce = '';
  const sent: string[] = [];
  const sandbox: E2BSandbox = { files: { write: async () => {}, read: async () => '' },
    commands: { run: async () => ({ stdout: process.version, stderr: '', exitCode: 0 }),
      startBackground: async (_cmd, opts) => {
        stdout = opts.onStdout; nonce = opts.envs!.MANUS_WEB_NONCE;
        stdout(JSON.stringify({ version: 1, nonce, ready: true }) + '\n');
        return { pid: 1, sendStdin: async (data) => { sent.push(data); }, wait: () => new Promise(() => {}),
          kill: async () => true, disconnect: async () => {} };
      } }, kill: async () => {} };
  const relay = await startTaskMcpRelay(sandbox, host, Date.now() + 5000);
  const id = randomUUID();
  stdout(JSON.stringify({ version: 1, nonce, id, tool: 'fetch_content', args: { urls: ['https://example.com/'] } }) + '\n');
  await vi.waitFor(() => expect(sent).toHaveLength(1));
  expect(Buffer.byteLength(sent[0]!, 'utf8')).toBeGreaterThan(261_000);
  expect(Buffer.byteLength(sent[0]!, 'utf8')).toBeLessThanOrEqual(262_144);
  expect(JSON.parse(sent[0]!).result).toEqual(result);
  expect(relay.failed()).toBe(false);
  await relay.stop();
});
