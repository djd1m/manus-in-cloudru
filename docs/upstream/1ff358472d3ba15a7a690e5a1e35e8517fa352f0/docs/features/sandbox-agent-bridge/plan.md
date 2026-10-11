# Plan: Sandbox Agent Bridge — Fix Sandbox Agent SDK Startup Timeout

## Problem

`sandbox-agent server` binary (from `https://releases.rivet.dev/sandbox-agent/0.2.x/install.sh`) не существует или не работает. E2B sandbox создаётся, но `waitForReady` polling `GET /health` на порту 3000 таймаутит через 30с → `AGENT_SDK_TIMEOUT`.

## Root Cause

Dockerfile строка 29: `curl -fsSL https://releases.rivet.dev/sandbox-agent/0.2.x/install.sh | sh` — этот URL не отдаёт рабочий бинарник. "Sandbox Agent SDK (Rivet)" — концептуальный компонент, который нужно реализовать.

## Solution

Заменить несуществующий `sandbox-agent` бинарник на собственный **sandbox-server** — легковесный Node.js HTTP/SSE сервер внутри E2B sandbox, который оборачивает Claude Code SDK (`@anthropic-ai/claude-code`).

**Это platform code (тонкий HTTP-мост), НЕ agent engine.** Claude Code остаётся агентом.

## API Contract (что ожидает SandboxAgentClient)

```
GET  /health                      → 200 { status: "ok" }
POST /sessions                    → 201 { id: "<uuid>" }
POST /sessions/:id/messages       → 200 { ok: true }
GET  /sessions/:id/events         → SSE stream (text/event-stream)
POST /sessions/:id/interrupt      → 200 { ok: true }
```

## Architecture

```
┌─ E2B Sandbox ─────────────────────────────────────┐
│                                                     │
│  sandbox-server (Node.js :3000)                     │
│    ├── GET /health                                  │
│    ├── POST /sessions → spawn Claude Code process   │
│    ├── POST /sessions/:id/messages → stdin pipe     │
│    ├── GET /sessions/:id/events → SSE from stdout   │
│    └── POST /sessions/:id/interrupt → SIGINT        │
│              │                                      │
│              ↓                                      │
│  claude --output-format stream-json                 │
│    --dangerously-skip-permissions                   │
│    --max-turns 200                                  │
│    -p "user prompt"                                 │
│                                                     │
│  /workspace/    ← user files + CLAUDE.md            │
│  /artifacts/    ← output files                      │
└─────────────────────────────────────────────────────┘
```

## Complexity: medium

---

## Task List

### T1 — Create `e2b-template/sandbox-server/` (Node.js HTTP bridge)
**Status:** DONE

**Files:**
- `e2b-template/sandbox-server/package.json`
- `e2b-template/sandbox-server/server.mjs` (483 lines)

**Implemented:**
- Single-file ESM server (no build step, Node.js native)
- `GET /health`, `POST /sessions`, `POST /sessions/:id/messages`, `GET /sessions/:id/events` (SSE), `POST /sessions/:id/interrupt`
- Bonus: `GET /sessions/:id/poll?after=N` (HTTP polling fallback for proxies that kill SSE)
- `socat EXEC:...,pty,ctty,setsid,stderr STDOUT` PTY wrapper for Claude CLI
- Event buffering, keepalive SSE pings every 5s, crash protection handlers

### T2 — Update `e2b-template/e2b.Dockerfile`
**Status:** DONE
- Removed `curl .../sandbox-agent/...`
- Added `COPY sandbox-server/ /opt/sandbox-server/` + `npm install --production`

### T3 — Update `sandbox-manager.ts` (start command)
**Status:** DONE (different approach)
- `SandboxManager` runs Claude CLI directly via socat PTY, bypassing sandbox-server HTTP layer
- Two implementations coexist: sandbox-server (HTTP bridge in template) and SandboxManager (direct exec)

### T4 — Update `e2b-template/setup.sh` verification
**Status:** DONE
- Checks `test -f /opt/sandbox-server/server.mjs`

### T5 — Test sandbox-server locally
**Status:** NOT FORMALLY TESTED
- Tested through E2B sandbox integration

### T6 — Rebuild E2B template
**Status:** DONE
- Template ID: `70gct1blav73hlq5qqqi` (referenced in SandboxConfigSchema default)

---

## Dependency Graph

```
T1 (sandbox-server)
  ├── T2 (Dockerfile)
  │     └── T6 (rebuild template)
  ├── T3 (sandbox-manager.ts)
  ├── T4 (setup.sh)
  └── T5 (local test) ‖
```

## Files to Create/Modify

| # | File | Action | Status |
|---|------|--------|--------|
| 1 | `e2b-template/sandbox-server/package.json` | CREATE | DONE |
| 2 | `e2b-template/sandbox-server/server.mjs` | CREATE | DONE |
| 3 | `e2b-template/e2b.Dockerfile` | MODIFY | DONE |
| 4 | `packages/sandbox/src/sandbox-manager.ts` | MODIFY | DONE |
| 5 | `e2b-template/setup.sh` | MODIFY | DONE |
| 6 | `e2b-template/e2b.toml` | MODIFY | DONE |

## Risks

- Claude Code CLI `--output-format stream-json` формат может отличаться от ожидаемого — нужен маппинг событий
- Claude Code может не поддерживать stdin для follow-up messages в stream mode — fallback: создавать новую сессию
- E2B template rebuild требует `E2B_API_KEY` и может занять 5-10 минут
