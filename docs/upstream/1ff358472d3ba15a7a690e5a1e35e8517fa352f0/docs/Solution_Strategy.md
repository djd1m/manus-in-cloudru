# Solution Strategy: МанусРУ

## Problem Statement (SCQA)

**Situation:** AI-агенты типа Manus.im ($100M ARR, acquired by Meta) доказали product-market fit для автономного выполнения задач через cloud sandbox.

**Complication:** На RU/CIS рынке нет ни одного такого продукта. Построение custom agent engine — 6+ месяцев и $200K+.

**Question:** Как выйти на рынок за 60 дней с quality-parity Manus?

**Answer:** Не строить agent engine. Запускать **Claude Code** (лучший coding agent) внутри **E2B sandbox**, управлять через **Sandbox Agent SDK**, расширять через **MCP** и **skills**. Строить только UI, billing и sandbox lifecycle.

---

## Core Architecture Decision

```
ТРАДИЦИОННЫЙ ПОДХОД (Manus, 6+ мес):
User → Custom API → Custom Planner → Custom Executor → Custom Verifier
  → Custom LLM Router → Custom Context Engine → Custom Tools → Sandbox

НАШ ПОДХОД (60 дней):
User → Our API → Sandbox Agent SDK → Claude Code в E2B sandbox
  → Claude Code делает ВСЁ (planning, execution, verification, parallelism)
  → + MCP серверы (browser, external APIs)
  → + Custom skills/agents (specialization)
```

### Build vs Reuse Matrix

| Component | Build (us) | Reuse (OSS/SDK) |
|-----------|:----------:|:---------------:|
| Web UI & Dashboard | ✅ | |
| Auth & User Management | ✅ | |
| Billing & Quotas | ✅ | |
| Sandbox Lifecycle | ✅ | |
| Event Bridge (SSE→WS) | ✅ | |
| E2B Template | ✅ | |
| Task Templates (RU) | ✅ | |
| Agent Engine | | ✅ Claude Code |
| Agent Control API | | ✅ Sandbox Agent SDK |
| Code Execution | | ✅ Claude Code native |
| Browser Automation | | ✅ browser-use MCP |
| Parallelism | | ✅ Claude Code Task/Teams |
| Context Management | | ✅ Claude Code built-in |
| Sandbox Infrastructure | | ✅ E2B (Firecracker) |

**Результат:** ~35% custom code, ~65% reuse. Time-to-market: 60 дней вместо 180+.

---

## TRIZ Analysis

### Contradiction #1: Feature Richness vs Development Time
**TRIZ Principle 25 (Self-Service):** Claude Code уже умеет code gen, research, browser (через MCP), web building. Конфигурируем вместо кодируем.

### Contradiction #2: Quality vs Cost
**TRIZ Principle 3 (Local Quality):** Main session на Opus ($15/1M), subagents на Sonnet ($3/1M) via `CLAUDE_CODE_SUBAGENT_MODEL`. Cost 3-5x ниже без потери orchestration quality.

### Contradiction #3: RU Compliance vs Infrastructure
**TRIZ Principle 2 (Extraction):** User data в РФ (VPS), sandbox execution в E2B cloud (MVP) → E2B self-hosted в РФ (scale).

---

## Recommended Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | Next.js 15 | SSR, React, App Router |
| **Backend** | Fastify (Node.js) | API Gateway, billing, auth |
| **Agent** | Claude Code CLI in E2B | Full autonomous agent |
| **Agent API** | Sandbox Agent SDK | HTTP/SSE control of Claude Code |
| **Sandbox** | E2B (Firecracker) | Isolated execution environment |
| **Browser** | browser-use MCP | Browser automation via MCP |
| **Database** | PostgreSQL + Prisma | Users, tasks, billing |
| **Cache** | Redis | Sessions, queues |
| **Queue** | BullMQ | Sandbox lifecycle jobs |
| **Storage** | MinIO | Artifacts, uploads |
| **Auth** | Lucia Auth | Sessions, OAuth |
| **Payments** | ЮKassa | RU payments |
| **Deploy** | Docker Compose on VPS | Platform services |

---

## Key Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Agent engine | Claude Code (reuse) | 60% less code, Opus-quality reasoning |
| Agent API | Sandbox Agent SDK | Unified API, agent-swappable |
| Sandbox | E2B Firecracker | <200ms boot, same as Manus |
| Browser | browser-use MCP | Native MCP, cloud + self-hosted |
| Parallelism | Claude Code Task/Teams | Built-in, up to 10 workers |
| LLM cost control | Subagent model routing | Main Opus, workers Sonnet |
| Pricing | Subscription (not credits) | Main Manus pain point |
