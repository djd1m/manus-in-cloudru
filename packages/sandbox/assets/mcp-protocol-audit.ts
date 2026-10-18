import { randomBytes } from 'node:crypto';
import { constants } from 'node:fs';
import { chmod, lstat, mkdtemp, open, rename, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ServerResponse } from 'node:http';

export const MCP_PROTOCOL_AUDIT_PREFIX = 'manus-mcp-protocol-';
export const MCP_PROTOCOL_AUDIT_FILE = 'audit.json';
const RESPONSE_LIMIT = 16 * 1024;
const RECORD_LIMIT = 16;
const FILE_LIMIT = 256 * 1024;
const QUEUE_LIMIT = 4;
type Method = 'initialize' | 'tools/list';
type Record = { method: Method; id?: string | number; status: 200; jsonrpc: '2.0'; result: unknown };
type Envelope = { version: 1; scope: 'first-completed-handshake';
  state: 'pending' | 'complete' | 'unusable'; records: Record[]; failure?: string };

const object = (value: unknown): value is globalThis.Record<string, unknown> => Boolean(value)
  && typeof value === 'object' && !Array.isArray(value);
const privateIdValues = [process.env.MANUS_WEB_NONCE, process.env.FM_API_KEY, process.env.FM_GATEWAY_KEY]
  .filter((value): value is string => typeof value === 'string' && value.length >= 8);
const safeId = (value: unknown): value is string | number => typeof value === 'string'
  ? Buffer.byteLength(value) <= 128 && !/[\x00-\x1f\x7f]/.test(value)
    && privateIdValues.every((privateValue) => !value.includes(privateValue))
  : typeof value === 'number' && Number.isSafeInteger(value);
const bytes = (chunk: unknown, encoding?: BufferEncoding): Buffer | null => {
  if (chunk === undefined || chunk === null) return Buffer.alloc(0);
  if (typeof chunk === 'string') return Buffer.from(chunk, encoding);
  if (Buffer.isBuffer(chunk) || chunk instanceof Uint8Array) return Buffer.from(chunk);
  return null;
};

/** Captures only completed SDK responses, never the client request body or tool calls. */
export async function createMcpProtocolAudit(options: { directory?: string; onFailure?: (reason: string) => void } = {}) {
  const dir = await mkdtemp(join(options.directory ?? tmpdir(), MCP_PROTOCOL_AUDIT_PREFIX));
  await chmod(dir, 0o700);
  const path = join(dir, MCP_PROTOCOL_AUDIT_FILE);
  const flags = constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW;
  const initial = await open(path, flags, 0o600);
  try { await initial.chmod(0o600); await initial.writeFile(JSON.stringify({ version: 1,
    scope: 'first-completed-handshake', state: 'pending', records: [] }) + '\n'); }
  finally { await initial.close(); }
  const verify = async () => {
    const [directory, file] = await Promise.all([lstat(dir), lstat(path)]);
    if (!directory.isDirectory() || directory.isSymbolicLink() || (directory.mode & 0o777) !== 0o700
      || !file.isFile() || file.isSymbolicLink() || (file.mode & 0o777) !== 0o600
      || (process.getuid && (directory.uid !== process.getuid() || file.uid !== process.getuid())))
      throw new Error('unsafe_audit_file');
  };
  await verify();
  const records: Record[] = [];
  let failed = false;
  let sealed = false;
  let poisoned = false;
  let pending = 0;
  let active = 0;
  let serial = Promise.resolve();
  const report = (reason: string) => { try { options.onFailure?.(reason); } catch { /* audit remains unusable */ } };
  const invalidate = async (reason: string) => {
    if (failed || sealed) return;
    failed = true; sealed = true;
    // No complete snapshot has been published before the window seals. If the
    // marker cannot be written, the original pending file is still unusable.
    try { await persist({ version: 1, scope: 'first-completed-handshake', state: 'unusable', records: [], failure: reason }); }
    catch { /* pending or missing evidence cannot qualify */ }
    report(reason);
  };
  const persist = async (next: Envelope) => {
    const encoded = JSON.stringify(next) + '\n';
    if (Buffer.byteLength(encoded) > FILE_LIMIT) throw new Error('audit_file_limit');
    await verify();
    const temporary = join(dir, `pending-${randomBytes(8).toString('hex')}`);
    const handle = await open(temporary, flags, 0o600);
    try {
      await handle.chmod(0o600);
      await handle.writeFile(encoded);
      await handle.sync();
    } finally { await handle.close(); }
    try { await rename(temporary, path); }
    catch (error) { await unlink(temporary).catch(() => {}); throw error; }
  };
  const enqueue = (next: { record?: Record; failure?: string }) => {
    if (sealed || poisoned) return;
    if (pending >= QUEUE_LIMIT) {
      poisoned = true;
      serial = serial.then(() => invalidate('queue_limit')).catch(() => invalidate('write_failed'));
      return;
    }
    if (next.failure) poisoned = true;
    pending++;
    serial = serial.then(async () => {
      if (failed) return;
      if (next.failure) { await invalidate(next.failure); return; }
      if (poisoned) return;
      if (records.length >= RECORD_LIMIT) { await invalidate('record_limit'); return; }
      if (next.record!.method !== (records.length === 0 ? 'initialize' : 'tools/list') || records.length > 1) {
        await invalidate('handshake_order'); return;
      }
      records.push(next.record!);
    }).catch(() => invalidate('write_failed')).then(async () => {
      pending--;
      if (!sealed && !poisoned && pending === 0 && active === 0 && records.length === 2) {
        // The first completed handshake is the entire audit scope. Seal before
        // asynchronous publication so no later request can change the witness.
        sealed = true;
        try { await persist({ version: 1, scope: 'first-completed-handshake', state: 'complete', records }); }
        catch { failed = true; report('write_failed'); }
      }
    });
  };
  const observe = (request: unknown, response: ServerResponse) => {
    if (sealed || !object(request) || (request.method !== 'initialize' && request.method !== 'tools/list')) return;
    active++;
    const method = request.method as Method;
    const requestId = safeId(request.id) ? request.id : undefined;
    const originalWrite = response.write;
    const originalEnd = response.end;
    let fragments: Buffer[] = [];
    let size = 0;
    let invalid = false;
    let finished = false;
    let completed = false;
    const complete = (next: { record?: Record; failure?: string }) => {
      if (completed) return;
      completed = true; active--;
      enqueue(next);
    };
    const retain = (chunk: unknown, encoding?: BufferEncoding) => {
      if (invalid) return;
      const part = bytes(chunk, encoding);
      if (!part || size + part.length > RESPONSE_LIMIT) { invalid = true; fragments = []; return; }
      size += part.length;
      if (part.length) fragments.push(part);
    };
    response.write = function (this: ServerResponse, ...args: Parameters<ServerResponse['write']>) {
      const result = originalWrite.apply(this, args);
      retain(args[0], typeof args[1] === 'string' ? args[1] : undefined);
      return result;
    } as ServerResponse['write'];
    response.end = function (this: ServerResponse, ...args: Parameters<ServerResponse['end']>) {
      const result = originalEnd.apply(this, args);
      retain(typeof args[0] === 'function' ? undefined : args[0], typeof args[1] === 'string' ? args[1] : undefined);
      return result;
    } as ServerResponse['end'];
    response.once('finish', () => {
      finished = true;
      if (invalid) { complete({ failure: 'response_limit' }); return; }
      if (response.statusCode !== 200) { complete({ failure: 'response_status' }); return; }
      let parsed: unknown;
      try { parsed = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(fragments))); }
      catch { complete({ failure: 'response_json' }); return; }
      if (!object(parsed) || parsed.jsonrpc !== '2.0' || !('result' in parsed) || 'error' in parsed
        || ('id' in request && parsed.id !== request.id) || !object(parsed.result)) {
        complete({ failure: 'response_mismatch' }); return;
      }
      const result = parsed.result;
      if (method === 'initialize') {
        if (!Object.keys(result).every((key) => ['protocolVersion', 'capabilities', 'serverInfo'].includes(key))
          || typeof result.protocolVersion !== 'string' || !object(result.capabilities)
          || !object(result.capabilities.tools) || !object(result.serverInfo)) {
          complete({ failure: 'initialize_shape' }); return;
        }
      } else if (!Array.isArray(result.tools) || Object.keys(result).some((key) => key !== 'tools')
        || result.tools.some((tool: unknown) => !object(tool) || typeof tool.name !== 'string')
        || JSON.stringify(result.tools.map((tool: { name: string }) => tool.name).sort()) !== '["fetch_content","search"]') {
        complete({ failure: 'catalog_shape' }); return;
      }
      complete({ record: { method, ...(requestId === undefined ? {} : { id: requestId }), status: 200, jsonrpc: '2.0', result } });
      fragments = [];
    });
    response.once('close', () => { if (!finished) complete({ failure: 'response_closed' }); });
    response.once('error', () => complete({ failure: 'response_error' }));
  };
  return { path, observe, flush: async () => { await serial; }, unusable: () => failed };
}
