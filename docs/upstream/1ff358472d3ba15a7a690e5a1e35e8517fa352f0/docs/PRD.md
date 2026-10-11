# PRD: МанусРУ — AI Agent Platform for RU/CIS

## Vision

Первый автономный AI-агент для русскоязычного рынка. Пользователь описывает задачу → Claude Code выполняет её в изолированном cloud sandbox → пользователь получает готовый результат (файлы, данные, сайт, отчёт).

## Architecture Principle

**Мы не строим agent engine.** Мы строим platform вокруг Claude Code:
- Claude Code = agent (planning, execution, verification)
- E2B = sandbox (isolated Firecracker microVM)
- Sandbox Agent SDK = control plane (HTTP/SSE)
- MCP = tool extensions (browser, external APIs)
- Our code = UI + billing + sandbox lifecycle

---

## Target Users

| Persona | JTBD | Plan |
|---------|------|------|
| **Фрилансер Анна** | "Автоматизируй рутину: исследования, отчёты, парсинг" | Starter |
| **Предприниматель Дмитрий** | "Замени 2-3 часа работы AI-агентом" | Pro |
| **Аналитик Мария** | "Собери данные из 10 источников в один отчёт" | Pro |
| **Разработчик Алексей** | "Сгенерируй и запусти прототип за час" | Pro |

---

## Feature Requirements

### Epic 1: Task Submission & Classification

**F1.1: Task Input**
- Text input (до 10,000 символов) + file upload (до 50MB)
- Task template selection (Research, Code, Browse, Build)
- Complexity estimation перед запуском (simple/medium/complex)
- Step-by-step mode toggle

**F1.2: Task Templates (pre-configured Claude Code prompts)**

| Template | Claude Code Config | MCP Required |
|----------|--------------------|-------------|
| Research & Analysis | Multi-subagent parallel search + synthesis | web-search |
| Code Generation | Code writing + testing + execution | - |
| Browser Data Collection | Navigate + extract + structure | browser-use |
| Web App Building | Generate HTML/CSS/JS + preview | - |
| Document Generation | Create docs/spreadsheets/presentations | - |
| Data Processing | Upload CSV → process → visualize | - |

### Epic 2: Agent Execution (Claude Code in E2B)

**F2.1: Sandbox Lifecycle**
- Create E2B sandbox from custom template (<200ms boot)
- Inject user files into sandbox filesystem
- Configure Claude Code: system prompt, MCP servers, subagents, model selection
- Start Claude Code session via Sandbox Agent SDK
- Stream events (SSE) from sandbox to our API
- Collect artifacts on completion
- Destroy sandbox after task done (or timeout)

**F2.2: Claude Code Configuration per Task**

```
CLAUDE.md (injected into sandbox per task):
- System prompt: "You are МанусРУ AI Agent. Task: {user_input}"
- Available tools: Bash, Read, Write, browser-use MCP
- Subagent strategy: use Task tool for parallel research
- Model config: main=opus, subagents=sonnet
- Output: save all deliverables to /artifacts/
- Language: respond in Russian
```

**F2.3: Claude Code subagents (pre-configured in sandbox)**

| Agent | Purpose | Model |
|-------|---------|-------|
| `researcher` | Web research, data gathering | Sonnet |
| `coder` | Code generation, debugging | Sonnet |
| `reviewer` | Quality check, verification | Haiku |
| `browser-agent` | Browser automation via MCP | Sonnet |
| `writer` | Documents, reports, presentations | Sonnet |

### Epic 3: Real-Time Monitoring

**F3.1: Event Streaming**
- Sandbox Agent SDK → SSE → Our API → WebSocket → Frontend
- Event types: agent_message, tool_call, tool_result, subagent_spawn, file_created, task_complete, error
- Live console output (stdout/stderr from sandbox)
- Screenshots from browser automation

**F3.2: User Controls**
- Interrupt/Pause/Resume (via Sandbox Agent SDK)
- Send follow-up message to agent mid-task
- Approve/deny tool execution (step-by-step mode)

### Epic 4: Deliverables

**F4.1: Artifact Collection**
- All files from /artifacts/ in sandbox → uploaded to MinIO
- Inline preview: markdown, HTML, images, code
- Download: individual files or ZIP
- Shareable public link (with expiration)

**F4.2: Web App Preview**
- If Claude Code creates a web app → port forwarding from sandbox
- Live preview URL while sandbox is active
- Export as ZIP for self-hosting

### Epic 5: Auth & Billing

**F5.1: Authentication**
- Email + password, OAuth (Яндекс, VK, Google, GitHub)
- Session management (Lucia Auth)

**F5.2: Subscription Plans**

| Plan | Price | Tasks/mo | Concurrent | Timeout | Model |
|------|-------|----------|------------|---------|-------|
| Free | 0₽ | 3/day | 1 | 10 min | Sonnet |
| Starter | 990₽/мес | 100 | 2 | 20 min | Sonnet |
| Pro | 2,990₽/мес | 500 | 5 | 30 min | Opus+Sonnet |
| Business | 9,990₽/мес | 2000 | 10 | 60 min | Opus+Sonnet |

**F5.3: Payments** — ЮKassa (cards, Mir, SBP, wallets), auto-renewal

### Epic 6: Telegram Bot (Phase 2)
- Send task via Telegram → create sandbox → stream results back
- Quick actions: /newtask, /status, /history

---

## Non-Functional Requirements

| Requirement | Target |
|-------------|--------|
| Sandbox boot time | < 500ms (E2B: <200ms + config) |
| First agent action | < 3 seconds |
| Web UI LCP | < 2 seconds |
| WebSocket latency | < 100ms |
| Uptime | 99.5% (MVP), 99.9% (v2) |
| Data location | User data: RU VPS |
| Concurrent sandboxes | 100 (MVP) → 1000 (scale) |

---

## Success Metrics

| Metric | M3 | M6 | M12 |
|--------|----|----|-----|
| Paid users | 50 | 500 | 5,000 |
| MRR | $1K | $12K | $120K |
| Task completion rate | 75% | 82% | 88% |
| Avg task time | < 5 min | < 3 min | < 2 min |

---

## Phasing

### Phase 1: Core MVP (Week 1-4)
- Web UI (dashboard, task input, real-time monitoring, results)
- Sandbox lifecycle (E2B create/configure/destroy)
- Claude Code integration (Sandbox Agent SDK)
- Event streaming (SSE → WebSocket)
- Auth + billing (Free + Starter)
- 3 task templates (Research, Code, Document)

### Phase 2: Growth (Week 5-8)
- Browser automation (browser-use MCP)
- Wide Research (parallel subagents)
- Web App Builder template
- Full billing (all plans)
- Telegram bot
- More task templates

### Phase 3: Scale (Week 9-12)
- E2B self-hosted (152-ФЗ)
- Scheduled/recurring tasks
- Team accounts
- API access
- Custom skills marketplace

---

## Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Claude API cost too high | High | Subagent model routing, task caps |
| Anthropic API blocked from RU | High | Proxy + Sandbox Agent SDK supports Codex/OpenCode swap |
| E2B outage | High | Self-hosted fallback, Docker fallback |
| Low task completion rate | Medium | Better prompts, task templates, retry logic |
| Sandbox escape attempt | Low | E2B Firecracker isolation (hardware-level) |

## Out of Scope (MVP)
- Mobile native app, voice input, image/video generation
- Multi-user collaboration, custom model fine-tuning
- On-premise enterprise, plugin marketplace
