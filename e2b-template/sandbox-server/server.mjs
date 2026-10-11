/**
 * sandbox-server — Lightweight HTTP/SSE bridge wrapping Claude Code CLI.
 *
 * Runs inside E2B sandbox on port 3000. Exposes the REST API that
 * SandboxAgentClient expects:
 *
 *   GET  /health                  → { status: "ok" }
 *   POST /sessions                → { id }
 *   POST /sessions/:id/messages   → { ok: true }
 *   GET  /sessions/:id/events     → SSE stream (text/event-stream)
 *   POST /sessions/:id/interrupt  → { ok: true }
 *
 * Claude Code CLI is spawned with `--output-format stream-json` and its
 * stdout is parsed line-by-line, mapped to the SSE event types expected
 * by the platform event-normalizer.
 */

import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { randomUUID } from 'node:crypto';
import { appendFileSync, writeFileSync } from 'node:fs';

// ── Config ──────────────────────────────────────────────────────────────────

const PORT = parseInt(process.argv.find((_, i, a) => a[i - 1] === '--port') ?? '3000', 10);

// ── Session Store ───────────────────────────────────────────────────────────

/** @type {Map<string, { process: import('node:child_process').ChildProcess, sseClients: Set<import('node:http').ServerResponse>, done: boolean, eventBuffer: Array<object>, eventSeq: number }>} */
const sessions = new Map();

// ── Helpers ─────────────────────────────────────────────────────────────────

function jsonResponse(res, status, body) {
  const data = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(data),
  });
  res.end(data);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString()));
      } catch {
        resolve(null);
      }
    });
    req.on('error', reject);
  });
}

/**
 * Broadcast an SSE event to all connected clients for a session.
 * @param {string} sessionId
 * @param {object} eventData — will be JSON-serialized as `data:` frame
 */
/** Event log file path — used as fallback when HTTP polling fails */
const EVENT_LOG_PATH = '/tmp/sandbox-events.jsonl';

function broadcast(sessionId, eventData) {
  const session = sessions.get(sessionId);
  if (!session) return;
  // Buffer event for polling clients
  const seq = session.eventSeq++;
  const buffered = { seq, ...eventData };
  session.eventBuffer.push(buffered);
  // Write to file as fallback for when HTTP server crashes
  try {
    appendFileSync(EVENT_LOG_PATH, JSON.stringify(buffered) + '\n');
  } catch { /* ignore file write errors */ }
  // SSE broadcast
  const frame = `data: ${JSON.stringify(eventData)}\n\n`;
  for (const client of session.sseClients) {
    try { client.write(frame); } catch { /* ignore dead clients */ }
  }
}

// ── Claude Code stream-json → SSE event mapping ────────────────────────────

/**
 * Map a Claude Code stream-json line to one or more RawAgentEvent objects.
 * Returns an array (may be empty if the line should be skipped).
 *
 * Claude Code `--output-format stream-json` emits JSON objects per line:
 *   { type: "assistant", message: { content: [{ type: "text", text: "..." }] } }
 *   { type: "content_block_start", content_block: { type: "tool_use", name: "...", id: "..." } }
 *   { type: "content_block_delta", delta: { type: "input_json_delta", partial_json: "..." } }
 *   { type: "content_block_stop" }
 *   { type: "result", subtype: "success", result: "..." }
 *   { type: "system", ... }
 *
 * We map these to the event types expected by event-normalizer:
 *   assistant_message, tool_use, tool_result, subagent_start, file_write, session_end, error
 */
function mapClaudeEvent(line) {
  let parsed;
  try {
    parsed = JSON.parse(line);
  } catch {
    return [];
  }

  const events = [];

  switch (parsed.type) {
    case 'assistant': {
      // Full assistant message with content blocks
      const content = parsed.message?.content;
      if (Array.isArray(content)) {
        for (const block of content) {
          if (block.type === 'text' && block.text) {
            events.push({ type: 'assistant_message', content: block.text });
          }
          if (block.type === 'tool_use') {
            events.push({ type: 'tool_use', name: block.name, input: block.input });
          }
        }
      }
      break;
    }

    case 'content_block_start': {
      const block = parsed.content_block;
      if (block?.type === 'tool_use') {
        events.push({ type: 'tool_use', name: block.name, input: block.input ?? {} });
      }
      if (block?.type === 'text' && block.text) {
        events.push({ type: 'assistant_message', content: block.text });
      }
      break;
    }

    case 'content_block_delta': {
      // Partial text deltas — aggregate into assistant_message
      const delta = parsed.delta;
      if (delta?.type === 'text_delta' && delta.text) {
        events.push({ type: 'assistant_message', content: delta.text });
      }
      break;
    }

    case 'tool_result':
    case 'tool_output': {
      const output = parsed.output ?? parsed.content ?? '';
      events.push({ type: 'tool_result', output: typeof output === 'string' ? output : JSON.stringify(output) });
      break;
    }

    case 'subagent': {
      if (parsed.subtype === 'start' || parsed.event === 'start') {
        events.push({ type: 'subagent_start', agentName: parsed.name ?? parsed.agentName ?? 'subagent' });
      }
      break;
    }

    case 'result': {
      events.push({
        type: 'session_end',
        result: typeof parsed.result === 'string' ? parsed.result : '',
        subtype: parsed.subtype ?? '',
      });
      break;
    }

    case 'error': {
      events.push({ type: 'error', error: parsed.error ?? parsed.message ?? 'Unknown error', code: parsed.code ?? 'AGENT_ERROR' });
      break;
    }

    // system, content_block_stop, etc. — skip
    default:
      break;
  }

  return events;
}

// ── Route handlers ──────────────────────────────────────────────────────────

function handleHealth(_req, res) {
  jsonResponse(res, 200, { status: 'ok' });
}

async function handleCreateSession(req, res) {
  const body = await readBody(req);
  const cwd = body?.cwd ?? '/workspace';
  const prompt = body?.prompt;

  const sessionId = randomUUID();

  // Build CLI args — pass prompt via -p flag when available to avoid stdin race
  const claudeArgs = [
    '--output-format', 'stream-json',
    '--dangerously-skip-permissions',
    '--max-turns', '200',
    '--verbose',
  ];
  if (typeof prompt === 'string' && prompt.length > 0) {
    claudeArgs.push('-p', prompt);
  }

  // Claude Code CLI requires a PTY to produce stream-json output.
  // We use `socat` to allocate a PTY and pipe output to stdout.
  const claudeCmd = ['claude', ...claudeArgs].map(a => `'${a.replace(/'/g, "'\\''")}'`).join(' ');
  const child = spawn('socat', [
    `EXEC:${claudeCmd},pty,ctty,setsid,stderr`,
    'STDOUT',
  ], {
    cwd,
    stdio: ['pipe', 'pipe', 'pipe'],
    env: {
      ...process.env,
      TERM: 'dumb',
      CI: '1',
    },
  });

  const session = {
    process: child,
    sseClients: new Set(),
    done: false,
    eventBuffer: [],
    eventSeq: 0,
  };
  sessions.set(sessionId, session);

  // Parse stdout line-by-line.
  // `script` merges stdout+stderr into one stream and may include ANSI codes.
  // We strip non-JSON lines and ANSI escape sequences before parsing.
  const rl = createInterface({ input: child.stdout });
  rl.on('line', (rawLine) => {
    // Strip ANSI escape codes
    const line = rawLine.replace(/\x1b\[[0-9;]*[a-zA-Z]|\x1b\][^\x07]*\x07|\x1b\[[\?]?[0-9;]*[a-zA-Z]/g, '').trim();
    if (!line || !line.startsWith('{')) return;

    const events = mapClaudeEvent(line);
    for (const event of events) {
      broadcast(sessionId, event);
    }
  });

  // Handle process exit
  child.on('close', (code) => {
    session.done = true;
    // Send session_end if not already sent
    broadcast(sessionId, { type: 'session_end', exitCode: code });
    // Close all SSE connections
    for (const client of session.sseClients) {
      client.end();
    }
    session.sseClients.clear();
  });

  child.on('error', (err) => {
    session.done = true;
    broadcast(sessionId, { type: 'error', error: err.message, code: 'PROCESS_ERROR' });
    for (const client of session.sseClients) {
      client.end();
    }
    session.sseClients.clear();
  });

  // stderr from `script` wrapper contains Claude CLI's stderr output
  const stderrRl = createInterface({ input: child.stderr });
  stderrRl.on('line', (line) => {
    process.stderr.write(`[session:${sessionId.slice(0, 8)}] ${line}\n`);
    broadcast(sessionId, { type: 'console_output', text: line, stream: 'stderr' });
  });

  jsonResponse(res, 201, { id: sessionId });
}

async function handleSendMessage(req, res, sessionId) {
  const session = sessions.get(sessionId);
  if (!session) {
    return jsonResponse(res, 404, { error: 'Session not found' });
  }
  if (session.done) {
    return jsonResponse(res, 410, { error: 'Session has ended' });
  }

  const body = await readBody(req);
  const message = body?.message;
  if (typeof message !== 'string') {
    return jsonResponse(res, 400, { error: 'Missing "message" field' });
  }

  // Write to Claude Code's stdin. In stream-json mode, Claude reads
  // the initial prompt from -p flag. For follow-up messages, we write
  // to stdin. If stdin piping doesn't work for follow-up, the client
  // should create a new session instead.
  try {
    session.process.stdin.write(message + '\n');
  } catch (err) {
    return jsonResponse(res, 500, { error: `Failed to write to process stdin: ${err.message}` });
  }

  jsonResponse(res, 200, { ok: true });
}

function handleStreamEvents(_req, res, sessionId) {
  const session = sessions.get(sessionId);
  if (!session) {
    return jsonResponse(res, 404, { error: 'Session not found' });
  }

  // SSE headers
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });

  // Send initial comment to establish connection
  res.write(':ok\n\n');

  session.sseClients.add(res);

  // Keepalive: send SSE comment every 15s to prevent proxy (GCP LB) from
  // closing idle connections. E2B routes through Google Cloud which has
  // aggressive idle timeout on streaming responses.
  const keepalive = setInterval(() => {
    res.write(':keepalive\n\n');
  }, 5_000);

  // If session is already done, close immediately
  if (session.done) {
    clearInterval(keepalive);
    res.write(`data: ${JSON.stringify({ type: 'session_end' })}\n\n`);
    res.end();
    return;
  }

  // Clean up on client disconnect
  req.on('close', () => {
    clearInterval(keepalive);
    session.sseClients.delete(res);
  });
}

async function handleInterrupt(_req, res, sessionId) {
  const session = sessions.get(sessionId);
  if (!session) {
    return jsonResponse(res, 404, { error: 'Session not found' });
  }
  if (session.done) {
    return jsonResponse(res, 410, { error: 'Session has ended' });
  }

  // Send SIGINT — socat forwards signals to the child process
  session.process.kill('SIGINT');

  jsonResponse(res, 200, { ok: true });
}

/**
 * GET /sessions/:id/poll?after=N
 * Returns buffered events with seq > after. Used as SSE fallback when the
 * E2B proxy does not support long-lived streaming connections.
 */
function handlePoll(_req, res, sessionId, after) {
  const session = sessions.get(sessionId);
  if (!session) {
    return jsonResponse(res, 404, { error: 'Session not found' });
  }

  const events = session.eventBuffer.filter((e) => e.seq > after);
  jsonResponse(res, 200, { events, done: session.done });
}

// ── Routing ─────────────────────────────────────────────────────────────────

/**
 * Simple path-based router. Extracts session ID from /sessions/:id/* paths.
 */
function parseRoute(req) {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const parts = url.pathname.split('/').filter(Boolean);

  // GET /health
  if (req.method === 'GET' && parts[0] === 'health') {
    return { handler: 'health' };
  }

  // POST /sessions
  if (req.method === 'POST' && parts[0] === 'sessions' && parts.length === 1) {
    return { handler: 'createSession' };
  }

  // /sessions/:id/*
  if (parts[0] === 'sessions' && parts.length >= 2) {
    const sessionId = parts[1];

    // POST /sessions/:id/messages
    if (req.method === 'POST' && parts[2] === 'messages') {
      return { handler: 'sendMessage', sessionId };
    }

    // GET /sessions/:id/events
    if (req.method === 'GET' && parts[2] === 'events') {
      return { handler: 'streamEvents', sessionId };
    }

    // GET /sessions/:id/poll?after=N
    if (req.method === 'GET' && parts[2] === 'poll') {
      const after = parseInt(url.searchParams.get('after') ?? '-1', 10);
      return { handler: 'poll', sessionId, after };
    }

    // POST /sessions/:id/interrupt
    if (req.method === 'POST' && parts[2] === 'interrupt') {
      return { handler: 'interrupt', sessionId };
    }
  }

  return { handler: 'notFound' };
}

// ── Server ──────────────────────────────────────────────────────────────────

const server = createServer(async (req, res) => {
  const route = parseRoute(req);

  try {
    switch (route.handler) {
      case 'health':
        return handleHealth(req, res);
      case 'createSession':
        return await handleCreateSession(req, res);
      case 'sendMessage':
        return await handleSendMessage(req, res, route.sessionId);
      case 'streamEvents':
        return handleStreamEvents(req, res, route.sessionId);
      case 'poll':
        return handlePoll(req, res, route.sessionId, route.after);
      case 'interrupt':
        return await handleInterrupt(req, res, route.sessionId);
      default:
        return jsonResponse(res, 404, { error: 'Not found' });
    }
  } catch (err) {
    console.error('Unhandled error:', err);
    jsonResponse(res, 500, { error: 'Internal server error' });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`sandbox-server listening on 0.0.0.0:${PORT}`);
  // Initialize event log file
  try { writeFileSync(EVENT_LOG_PATH, ''); } catch { /* ignore */ }
});

// Crash protection — keep process alive
process.on('uncaughtException', (err) => {
  console.error('Uncaught exception (kept alive):', err);
});
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection (kept alive):', reason);
});
// Ignore signals from socat/PTY that can kill the server
process.on('SIGHUP', () => console.log('SIGHUP ignored'));
process.on('SIGPIPE', () => console.log('SIGPIPE ignored'));

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down...');
  // Kill all active sessions
  for (const [id, session] of sessions) {
    if (!session.done) {
      session.process.kill('SIGTERM');
    }
  }
  server.close(() => process.exit(0));
});
