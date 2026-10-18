import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { z } from 'zod';
import { createMcpProtocolAudit } from './mcp-protocol-audit.js';

const nonce = process.env.MANUS_WEB_NONCE ?? '';
if (!/^[a-f0-9]{48}$/.test(nonce)) process.exit(2);
const port = Number(process.env.MANUS_WEB_PORT ?? '8765');
if (!Number.isInteger(port) || port < 1024 || port > 65535) process.exit(2);
const pending = new Map<string, (value: unknown) => void>();
let inflight = 0;
const ask = (tool: string, args: unknown): Promise<unknown> => {
  if (inflight >= 2) return Promise.resolve({ error: 'busy' });
  const id = randomUUID();
  const frame = JSON.stringify({ version: 1, nonce, id, tool, args });
  if (Buffer.byteLength(frame) > 16384) return Promise.resolve({ error: 'arguments_too_large' });
  inflight++;
  return new Promise((resolve) => { pending.set(id, resolve); process.stdout.write(frame + '\n'); });
};
let stdinPending = Buffer.alloc(0);
process.stdin.on('data', (chunk: Buffer) => {
  let offset = 0;
  while (offset < chunk.length) {
    const newline = chunk.indexOf(10, offset);
    const segment = chunk.subarray(offset, newline < 0 ? undefined : newline);
    if (stdinPending.length + segment.length > 262144) { process.exit(1); return; }
    stdinPending = Buffer.concat([stdinPending, segment]);
    if (newline < 0) return;
    const line = stdinPending.toString('utf8'); stdinPending = Buffer.alloc(0); offset = newline + 1;
    let frame: Record<string, unknown>;
    try { frame = JSON.parse(line); } catch { continue; }
    if (!frame || typeof frame !== 'object' || Array.isArray(frame) || frame.version !== 1
      || frame.nonce !== nonce || typeof frame.id !== 'string') continue;
    const reply = pending.get(frame.id);
    if (!reply) continue;
    pending.delete(frame.id); inflight--; reply(frame.result);
  }
});
process.stdin.on('end', () => { for (const resolve of pending.values()) resolve({ error: 'relay_disconnected' }); pending.clear();
  process.exit(1); });
let activeHttp = 0;
let audit: Awaited<ReturnType<typeof createMcpProtocolAudit>> | undefined;
const http = createServer(async (req, res) => {
  if (activeHttp >= 8) { res.writeHead(503).end(); return; }
  activeHttp++;
  try {
  const host = req.headers.host;
  const origin = req.headers.origin;
  if (req.url !== '/mcp' || ![`127.0.0.1:${port}`, `localhost:${port}`].includes(host ?? '') || (origin && ![`http://127.0.0.1:${port}`, `http://localhost:${port}`].includes(origin))) {
    res.writeHead(403).end(); return;
  }
  if (req.method !== 'POST' || Number(req.headers['content-length'] ?? 0) > 16384) { res.writeHead(413).end(); return; }
  let bodySize = 0;
  const chunks: Buffer[] = [];
  try {
    for await (const chunk of req) {
      bodySize += chunk.length;
      if (bodySize > 16384) { res.writeHead(413).end(); return; }
      chunks.push(chunk);
    }
  } catch { if (!res.headersSent) res.writeHead(400).end(); return; }
  let body: unknown;
  try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { res.writeHead(400).end(); return; }
  audit?.observe(body, res);
  const server = new McpServer({ name: 'manus-managed-web', version: '1.0.0' });
  server.registerTool('search', { description: 'Search public web pages. Returns source URLs and snippets.', inputSchema: z.object({ query: z.string() }).strict() },
    async ({ query }) => { const result = await ask('search', { query }); return { content: [{ type: 'text', text: JSON.stringify(result) }], isError: Boolean((result as { error?: unknown })?.error) }; });
  server.registerTool('fetch_content', { description: 'Fetch public HTTPS source URLs.', inputSchema: z.object({ urls: z.array(z.string()) }).strict() },
    async ({ urls }) => { const result = await ask('fetch_content', { urls }); return { content: [{ type: 'text', text: JSON.stringify(result) }], isError: Boolean((result as { error?: unknown })?.error) }; });
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  try { await server.connect(transport); await transport.handleRequest(req, res, body); }
  catch { if (!res.headersSent) res.writeHead(500).end(); }
  finally { await server.close(); }
  } finally { activeHttp--; }
});
void createMcpProtocolAudit({ onFailure: (reason) => process.stderr.write(`mcp_protocol_audit_unusable:${reason}\n`) })
  .then((created) => { audit = created; }, () => { process.stderr.write('mcp_protocol_audit_unusable:init_failed\n'); })
  .finally(() => http.listen(port, '127.0.0.1', () => process.stdout.write(JSON.stringify({ version: 1, nonce, ready: true }) + '\n')));
