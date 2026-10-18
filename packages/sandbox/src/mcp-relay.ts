import { createHash, randomBytes } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import type { E2BSandbox, SandboxBackgroundHandle } from './sandbox-manager.js';
import { withinDeadline } from './deadline.js';

const colocated = new URL('./assets/web-mcp-server.cjs', import.meta.url);
const asset = existsSync(colocated) ? colocated : new URL('../dist/assets/web-mcp-server.cjs', import.meta.url);
export const webMcpAssetBytes = () => readFileSync(asset);
export const webMcpAssetDigest = () => createHash('sha256').update(webMcpAssetBytes()).digest('hex');
export const webMcpConfigDigest = (runtimeId = 'claude') => createHash('sha256').update(runtimeId === 'claude'
  ? 'mcp-http-loopback-v1:search:fetch_content:strict:deny-native'
  : runtimeId === 'codex'
    ? 'mcp-http-loopback-v2:codex:search:fetch_content:strict:deny-native:per-tool-approve'
    : runtimeId === 'hermes'
      ? 'mcp-http-loopback-v2:hermes:search:fetch_content:strict:deny-native:cli-configured-server-key'
    : `mcp-http-loopback-v1:${runtimeId}:search:fetch_content:strict:deny-native`).digest('hex');
export interface WebRelayHost { call(frame: { id: string; tool: string; args: unknown }): Promise<unknown>; revoke(): void }

export async function startTaskMcpRelay(sandbox: E2BSandbox, host: WebRelayHost, deadlineAt: number) {
  if (!sandbox.commands.startBackground) throw new Error('background_unavailable');
  const startupCutoff = Math.min(deadlineAt, Date.now() + 10_000);
  const node = await withinDeadline(() => sandbox.commands.run('/usr/local/bin/node --version',
    { timeoutMs: Math.max(1, startupCutoff - Date.now()) }), startupCutoff);
  if (node.exitCode !== 0 || Number(node.stdout.match(/v(\d+)/)?.[1] ?? 0) < 20) throw new Error('node_unavailable');
  const nonce = randomBytes(24).toString('hex');
  const port = 20000 + randomBytes(2).readUInt16BE(0) % 30000;
  await withinDeadline(() => sandbox.files.write('/tmp/manus-web-mcp-server.cjs', webMcpAssetBytes()), startupCutoff);
  const config = JSON.stringify({ mcpServers: { manus_web: { type: 'http', url: `http://127.0.0.1:${port}/mcp` } } });
  await withinDeadline(() => sandbox.files.write('/tmp/manus-web-mcp.json', config), startupCutoff);
  let handle: SandboxBackgroundHandle | undefined;
  let terminated = false;
  let failed = false;
  let ready = false;
  let pending = '';
  let total = 0;
  let resolveReady!: () => void;
  let rejectReady!: (reason: Error) => void;
  const readyPromise = new Promise<void>((resolve, reject) => { resolveReady = resolve; rejectReady = reject; });
  void readyPromise.catch(() => {});
  const cleanup = new WeakMap<SandboxBackgroundHandle, Promise<void>>();
  const cleanupHandle = (current: SandboxBackgroundHandle) => {
    const prior = cleanup.get(current);
    if (prior) return prior;
    // Disconnect callbacks promptly even if kill stalls. Both SDK calls have
    // independent bounds; a late handle uses this exact same path.
    const work = Promise.allSettled([
      withinDeadline(() => current.disconnect(), Date.now() + 2000),
      withinDeadline(() => current.kill(), Date.now() + 2000),
    ]).then(() => {});
    cleanup.set(current, work);
    return work;
  };
  let stopping: Promise<void> | undefined;
  const stop = () => stopping ??= (async () => {
    terminated = true; host.revoke(); rejectReady(new Error('relay_stopped'));
    if (handle) await cleanupHandle(handle);
  })();
  const fail = () => { failed = true; void stop(); };
  let writes = Promise.resolve();
  let pendingWrites = 0;
  let inFlight = 0;
  const send = (frame: unknown) => {
    const serialized = JSON.stringify(frame) + '\n';
    total += Buffer.byteLength(serialized);
    if (Buffer.byteLength(serialized) > 262144 || total > 8 * 1024 * 1024 || pendingWrites >= 4) { fail(); return; }
    pendingWrites++;
    writes = writes.then(async () => { if (!terminated && handle) await withinDeadline(
      () => handle!.sendStdin(serialized), Math.min(deadlineAt, Date.now() + 2000)); })
      .catch(() => { fail(); }).finally(() => { pendingWrites--; });
  };
  const onLine = (line: string) => {
    if (Buffer.byteLength(line) > 16384) { fail(); return; }
    let frame: Record<string, unknown>;
    try { frame = JSON.parse(line); } catch { fail(); return; }
    if (!frame || typeof frame !== 'object' || Array.isArray(frame)) { fail(); return; }
    if (frame.version !== 1 || frame.nonce !== nonce) { fail(); return; }
    if (frame.ready === true) { if (!ready) { ready = true; resolveReady(); } return; }
    if (typeof frame.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(frame.id)
      || !['search', 'fetch_content'].includes(String(frame.tool))) { fail(); return; }
    if (inFlight >= 2) { send({ version: 1, nonce, id: frame.id, result: { error: 'busy' } }); return; }
    inFlight++;
    void host.call({ id: frame.id, tool: String(frame.tool), args: frame.args }).then((result) => {
      if (!terminated) send({ version: 1, nonce, id: frame.id, result });
    }, () => { if (!terminated) send({ version: 1, nonce, id: frame.id, result: { error: 'unavailable' } }); })
      .finally(() => { inFlight--; });
  };
  const stdout = (chunk: string) => {
    if (terminated) return;
    total += Buffer.byteLength(chunk);
    if (total > 8 * 1024 * 1024) { fail(); return; }
    let offset = 0;
    while (offset < chunk.length && !terminated) {
      const newline = chunk.indexOf('\n', offset);
      const segment = chunk.slice(offset, newline < 0 ? undefined : newline);
      if (Buffer.byteLength(pending) + Buffer.byteLength(segment) > 16384) { fail(); return; }
      pending += segment;
      if (newline < 0) break;
      onLine(pending); pending = ''; offset = newline + 1;
    }
  };
  const stderr = (chunk: string) => { total += Buffer.byteLength(chunk); if (total > 8 * 1024 * 1024) fail(); };
  try {
    const starting = sandbox.commands.startBackground('/usr/local/bin/node /tmp/manus-web-mcp-server.cjs', {
      onStdout: stdout, onStderr: stderr, timeoutMs: Math.max(1000, deadlineAt - Date.now()),
      envs: { MANUS_WEB_NONCE: nonce, MANUS_WEB_PORT: String(port) } });
    void starting.then(async (late) => {
      if (terminated) await cleanupHandle(late);
    }, () => {}).catch(() => {});
    handle = await withinDeadline(() => starting, startupCutoff);
    if (terminated) { await cleanupHandle(handle); throw new Error('relay_stopped'); }
    void handle.wait().then(() => { if (!terminated) fail(); }, () => { if (!terminated) fail(); });
    await withinDeadline(() => readyPromise, startupCutoff);
    if (terminated) throw new Error('relay_stopped');
    return { configPath: '/tmp/manus-web-mcp.json', endpoint: `http://127.0.0.1:${port}/mcp`, stop, failed: () => failed };
  } catch (error) { await stop(); throw error; }
}
