# МанусРУ — AI Agent Platform for RU/CIS

## Project Overview
Автономный AI-агент для русскоязычного рынка. Пользователь описывает задачу → Claude Code выполняет её в E2B sandbox → пользователь получает результат.

**Architecture Principle:** Мы НЕ строим agent engine. Claude Code IS the agent. Мы строим platform: UI, billing, sandbox lifecycle.

## Tech Stack
- **Frontend:** Next.js 15 (App Router), Tailwind, shadcn/ui, Zustand
- **Backend:** Fastify 5, TypeScript, Zod, Pino
- **Database:** PostgreSQL 16 + Prisma 6
- **Cache/Queue:** Redis 7 + BullMQ 5
- **Storage:** MinIO (S3-compatible)
- **Auth:** Lucia Auth 3
- **Payments:** ЮKassa
- **Sandbox:** E2B SDK (Firecracker microVM)
- **Agent Control:** Sandbox Agent SDK (Rivet) — HTTP/SSE
- **Agent:** Claude Code CLI (inside E2B sandbox)
- **Browser:** Playwright MCP (inside E2B sandbox)
- **Deploy:** Docker Compose on VPS (platform), E2B cloud (sandboxes)

## Architecture
```
manusru/
├── apps/
│   ├── web/               # Next.js frontend
│   ├── api/               # Fastify API + WebSocket
│   └── worker/            # BullMQ workers (sandbox lifecycle)
├── packages/
│   ├── shared/            # Shared types, utils, constants
│   ├── db/                # Prisma schema + migrations
│   ├── sandbox/           # E2B + Sandbox Agent SDK wrapper
│   └── config/            # Environment configs
├── e2b-template/          # Custom E2B sandbox template
│   ├── e2b.Dockerfile
│   ├── .claude/agents/    # Pre-configured subagents for sandbox
│   ├── .mcp.json          # MCP server configs
│   └── setup.sh
├── docker-compose.yml
└── docs/                  # SPARC documentation
```

## Key Flows
1. **Task submission:** POST /api/tasks → create E2B sandbox → start Sandbox Agent → send prompt → stream events
2. **Event streaming:** Sandbox Agent SDK (SSE) → API (bridge) → WebSocket → Frontend
3. **Artifact collection:** Claude Code saves to /artifacts/ → upload to MinIO → serve to user
4. **Sandbox lifecycle:** create → configure → execute → collect → destroy

## Parallel Execution Strategy
- Use `Task` tool for independent subtasks (research, testing, linting)
- Run tests, linting, type-checking in parallel
- For complex features: spawn specialized agents via subagent definitions
- Max 10 parallel Task workers per Claude Code session

## Commands
- `/init` — Initialize project from docs
- `/plan [feature]` — Plan a feature implementation
- `/test [scope]` — Run tests
- `/deploy [env]` — Deploy to environment
- `/feature [name]` — Full feature lifecycle (plan → validate → implement → review)
- `/myinsights [title]` — Capture development insight

## Agents
- `@planner` — Architecture & implementation planning
- `@coder` — Code generation & implementation
- `@code-reviewer` — Security, performance, quality review
- `@tdd-guide` — Test-driven development guidance

## Critical Rules
- NEVER build custom agent engine — use Claude Code
- NEVER manage Docker containers for sandboxes — use E2B SDK
- All sandbox communication via Sandbox Agent SDK (HTTP/SSE)
- Commit after each logical change: `type(scope): description`
- Russian for user-facing content, English for code/comments
- Check docs/insights.md before debugging known issues
