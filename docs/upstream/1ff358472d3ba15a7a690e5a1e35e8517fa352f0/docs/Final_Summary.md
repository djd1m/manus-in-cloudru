# МанусРУ — Executive Summary

## Overview

МанусРУ — первый автономный AI-агент для русскоязычного рынка, реплицирующий модель Manus.im ($100M ARR, acquired by Meta). Ключевое архитектурное решение: **не строить agent engine**, а запускать **Claude Code** (лучший coding agent) внутри **E2B sandbox**, управляя через **Sandbox Agent SDK**. Это сокращает time-to-market с 6 месяцев до 60 дней при quality-parity с Manus.

## Problem & Solution

**Problem:** 4M+ потенциальных пользователей в RU/CIS не имеют доступа к автономному AI-агенту с sandbox execution. Яндекс GPT и GigaChat — только чат-боты.

**Solution:** Platform вокруг Claude Code + E2B. Мы строим UI, billing и sandbox lifecycle. Claude Code делает всё остальное: planning, execution, verification, parallelism, browser automation (через MCP).

## Architecture

```
User → Our Platform (Next.js + Fastify + PostgreSQL) →
  → E2B Sandbox (Firecracker microVM) →
    → Sandbox Agent SDK (HTTP/SSE control) →
      → Claude Code CLI (the agent) →
        → MCP servers (browser-use, etc.) →
          → /artifacts/ (results)
```

**35% custom code, 65% reuse.** No custom agent engine.

## Key Features
1. **Agent Engine** — Claude Code (planning, execution, verification, parallelism)
2. **Sandbox** — E2B Firecracker microVM (<200ms boot, hardware isolation)
3. **Browser** — browser-use MCP (web scraping, automation)
4. **Parallelism** — Claude Code Task tool (up to 10 workers) + Agent Teams
5. **Real-time** — SSE from Sandbox Agent SDK → WebSocket to frontend
6. **Templates** — Pre-configured prompts: Research, Code, Browse, Web App, Document

## Tech Stack
Next.js + Fastify + PostgreSQL + Redis + MinIO + BullMQ + Lucia Auth + ЮKassa
**+ E2B SDK + Sandbox Agent SDK + Claude Code + browser-use MCP**

## Timeline
| Phase | Scope | Duration |
|-------|-------|----------|
| MVP | Core: UI + sandbox + Claude Code + 3 templates + billing | 4 weeks |
| Growth | Browser + parallelism + Telegram + more templates | 4 weeks |
| Scale | E2B self-hosted (152-ФЗ) + teams + API | 4 weeks |

## Metrics (Targets)
| M3 | M6 | M12 |
|----|----|----|
| 50 paid users, $1K MRR | 500 paid, $12K MRR | 5K paid, $120K MRR |

## Risks & Mitigations
| Risk | Mitigation |
|------|------------|
| Claude API cost | Subagent model routing (Opus main, Sonnet workers) |
| API blocked from RU | Proxy + Sandbox Agent SDK supports agent swap |
| E2B outage | Self-hosted fallback |

## Immediate Next Steps
1. `/init` → initialize project from docs
2. Build E2B template (Claude Code + MCP + agents)
3. Implement sandbox lifecycle (create → configure → stream → destroy)
4. Build Web UI (task input, event stream, results)
5. Add auth + billing (Lucia + ЮKassa)

## Documentation
| Document | Content |
|----------|---------|
| PRD.md | Features, personas, plans, phasing |
| Solution_Strategy.md | TRIZ, build vs reuse, tech decisions |
| Specification.md | User stories (Gherkin), data model, API, UI |
| Pseudocode.md | Core flows, templates, event bridge, E2B template |
| Architecture.md | C4 diagrams, deployment, security, scaling |
| Refinement.md | Edge cases, testing, optimization, security |
| Completion.md | Deployment, CI/CD, monitoring, launch checklist |
| Research_Findings.md | Technology assessment, market, unit economics |
| Final_Summary.md | This document |
