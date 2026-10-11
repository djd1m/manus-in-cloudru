# E2B Sandbox-Server Crash: PTY Requirement, SSE Proxy Kill, OOM

**Date:** 2026-02-18
**Tags:** #e2b #sandbox #claude-code #pty #sse #polling #oom

## Symptoms

1. Claude Code CLI spawned inside E2B sandbox produced **zero stdout** — process started but generated no output
2. When SSE streaming was used, E2B proxy **terminated connections immediately** (within 500ms)
3. sandbox-server (Node.js on port 3000 inside E2B) **crashed consistently after ~58 seconds**, returning `502 "The sandbox is running but port is not open"`
4. Final `result` event from Claude CLI never reached the API — task completed without summary

## Diagnostic

### Issue 1: CLI silent hang
- Direct `spawn('claude', [...])` produced zero stdout/stderr
- Test with `script -qfc 'claude ...' /dev/null` produced output — confirmed PTY requirement
- Claude Code CLI detects `process.stdout.isTTY` and changes behavior when not in a terminal

### Issue 2: SSE proxy kill
- `fetch()` to SSE endpoint returned response, but body stream terminated immediately
- Response headers included `via: 1.1 google` — E2B routes through Google Cloud Load Balancer
- GCP LB has aggressive idle timeout and doesn't support long-lived streaming responses through E2B's proxy layer
- Error: `SocketError: other side closed` from `undici`

### Issue 3: OOM crash at ~58s
- Sandbox allocated 2GB RAM
- Running simultaneously: Node.js sandbox-server (~50MB) + socat/PTY (~5MB) + Claude Code CLI (~200MB+) + subagent processes + bash commands spawned by CLI
- After ~58 seconds of active work (Claude spawning subagents, running curl/python), total memory exceeded 2GB
- Linux OOM killer terminated Node.js process → port 3000 closed → E2B proxy returned 502

### Issue 4: CLI onboarding requirement
- Claude Code CLI fetches policy limits on startup, then waits for onboarding acceptance
- Without `~/.claude.json` containing `{"hasCompletedOnboarding":true,"hasAcknowledgedTos":true}`, CLI hangs indefinitely in non-interactive mode

## Root Cause

Three independent issues compounding:

1. **PTY requirement** — Claude Code CLI requires a pseudo-terminal for `--output-format stream-json`. Without PTY, it silently produces no output.
2. **SSE incompatibility** — E2B's proxy layer (Google Cloud LB) does not support long-lived SSE connections. Connections are terminated almost immediately.
3. **Memory exhaustion** — 2GB insufficient for Claude Code + subagents + tool processes running concurrently.

## Solution

### 1. PTY wrapper with socat
```javascript
const claudeCmd = ['claude', ...args].map(a => `'${a.replace(/'/g, "'\\''")}'`).join(' ');
const child = spawn('socat', [
  `EXEC:${claudeCmd},pty,ctty,setsid,stderr`,
  'STDOUT',
], {
  cwd,
  stdio: ['pipe', 'pipe', 'pipe'],
  env: { ...process.env, TERM: 'dumb', CI: '1' },
});
```

### 2. Replace SSE with HTTP polling
```javascript
// Server: buffer events with sequence numbers
function handlePoll(req, res, sessionId, after) {
  const session = sessions.get(sessionId);
  const events = session.eventBuffer.filter(e => e.seq > after);
  jsonResponse(res, 200, { events, done: session.done });
}

// Client: poll every 500ms
const url = `${baseUrl}?after=${lastSeq}`;
const response = await fetch(url);
const { events, done } = await response.json();
```

### 3. Increase sandbox memory
```toml
# e2b.toml
memory_mb = 4_096  # was 2_048
```

### 4. Graceful 502 degradation
```typescript
// If poll fails after receiving events, treat as session end (not error)
if (consecutiveErrors >= MAX_RETRIES && lastSeq > -1) {
  yield { type: 'session_end' };  // synthetic
  return;
}
```

### 5. Crash protection
```javascript
process.on('uncaughtException', (err) => {
  console.error('Uncaught exception (kept alive):', err);
});
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection (kept alive):', reason);
});
```

### 6. Bake CLI onboarding into Dockerfile
```dockerfile
RUN echo '{"hasCompletedOnboarding":true,"hasAcknowledgedTos":true}' > /home/user/.claude.json
```

## Prevention

- **Always test CLI tools in E2B with PTY wrappers** — many CLI tools expect TTY and change behavior without it
- **Never assume SSE works through cloud proxies** — E2B, Cloudflare, AWS ALB all have different SSE support levels. HTTP polling is universally compatible.
- **Size sandbox memory for worst case** — agent + subagents + spawned tools. 4GB minimum for Claude Code with subagents.
- **Add crash protection to all Node.js servers in sandboxes** — `uncaughtException` and `unhandledRejection` handlers
- **Strip ANSI codes from PTY output** — socat PTY will include terminal escape sequences that break JSON parsing
- **Pre-accept all CLI onboarding prompts** in Dockerfile for non-interactive mode

## Files Modified

- `e2b-template/sandbox-server/server.mjs` — socat PTY wrapper, polling endpoint, crash protection, ANSI stripping
- `e2b-template/e2b.Dockerfile` — added socat package, .claude.json pre-acceptance
- `e2b-template/e2b.toml` — memory 2GB → 4GB
- `packages/sandbox/src/sandbox-agent-client.ts` — replaced SSE with polling, graceful 502 handling
- `packages/sandbox/src/event-normalizer.ts` — pass through result text from session_end
- `packages/sandbox/src/sandbox-manager.ts` — fallback task_complete generation
