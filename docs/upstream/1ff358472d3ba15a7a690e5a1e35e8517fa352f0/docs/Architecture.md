# Architecture: МанусРУ

## Architecture Pattern: Platform + Managed Agent

**Principle:** We build the platform (UI, billing, sandbox lifecycle). Claude Code IS the agent.

```
manusru/
├── apps/
│   ├── web/               # Next.js frontend
│   ├── api/               # Fastify API server
│   └── worker/            # BullMQ workers (sandbox lifecycle, cleanup)
├── packages/
│   ├── shared/            # Shared types, utils
│   ├── db/                # Prisma schema + migrations
│   ├── sandbox/           # E2B + Sandbox Agent SDK wrapper
│   └── config/            # Environment configs
├── e2b-template/          # Custom E2B sandbox template
│   ├── e2b.Dockerfile     # Template build definition
│   ├── .claude/           # Pre-configured Claude Code agents/skills
│   ├── .mcp.json          # MCP server configs
│   └── setup.sh           # Post-boot setup script
├── docker/
│   ├── docker-compose.yml
│   └── docker-compose.prod.yml
└── docs/
```

**Ключевое:** `apps/` содержит ТОЛЬКО platform code. Никакого agent engine.

---

## System Context (C4 Level 1)

```mermaid
graph TB
    User[Пользователь] -->|HTTPS/WSS| Platform[МанусРУ Platform]
    Platform -->|E2B SDK| E2B[E2B Cloud<br/>Firecracker microVMs]
    E2B -->|Contains| CC[Claude Code CLI<br/>+ Sandbox Agent SDK]
    CC -->|Anthropic API| Claude[Claude API<br/>Opus/Sonnet]
    CC -->|MCP| BrowserUse[browser-use<br/>MCP Server]
    Platform -->|S3| MinIO[MinIO Storage]
    Platform -->|API| YuKassa[ЮKassa Payments]
```

## Container Diagram (C4 Level 2)

```mermaid
graph TB
    subgraph "Platform (Docker Compose on VPS)"
        Web[Next.js :3000]
        API[Fastify API :4000]
        Worker[BullMQ Worker]
        PG[(PostgreSQL)]
        Redis[(Redis)]
        MinIO2[(MinIO)]
    end

    subgraph "E2B Sandbox (per task)"
        SA[Sandbox Agent SDK :3000]
        CC2[Claude Code CLI]
        MCP[MCP Servers]
        Agents[.claude/agents/]
    end

    Web --> API
    API --> PG
    API --> Redis
    API -->|E2B SDK| SA
    SA --> CC2
    CC2 --> MCP
    CC2 --> Agents
    Worker --> Redis
    API --> MinIO2
```

---

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | Next.js 15, Tailwind, shadcn/ui, Zustand | Web UI |
| **Backend** | Fastify 5, Zod, Pino | API Gateway |
| **Queue** | BullMQ 5 (Redis) | Sandbox lifecycle, cleanup |
| **Database** | PostgreSQL 16, Prisma 6 | Users, tasks, billing |
| **Cache** | Redis 7 | Sessions, rate limits |
| **Storage** | MinIO | Artifacts |
| **Auth** | Lucia Auth 3 | Sessions, OAuth |
| **Payments** | ЮKassa SDK | Russian payments |
| **Sandbox** | E2B SDK | Firecracker microVM management |
| **Agent Control** | Sandbox Agent SDK (Rivet) | HTTP/SSE to Claude Code |
| **Agent** | Claude Code CLI | The actual agent |
| **Browser** | browser-use MCP | Browser automation |
| **Monitoring** | Prometheus, Grafana, Pino | Metrics, logs |
| **Deploy** | Docker Compose on VPS | Platform only |

---

## Deployment Architecture

```
┌─── VPS (Platform, 8 vCPU / 32GB RAM) ─────────────────────┐
│                                                              │
│  nginx (TLS) → Next.js :3000  +  Fastify :4000              │
│  PostgreSQL :5432  |  Redis :6379  |  MinIO :9000            │
│  BullMQ Worker  |  Prometheus :9090  |  Grafana :3001        │
│                                                              │
│  NOTE: NO sandbox containers here.                           │
│  Sandboxes run in E2B cloud (Firecracker microVMs).         │
│                                                              │
└──────────────────────────────────────────────────────────────┘
         │
         │ E2B SDK (HTTPS) — create/destroy sandboxes
         │ Sandbox Agent SDK (HTTPS/SSE) — control Claude Code
         ↓
┌─── E2B Cloud (Firecracker) ──────────────────────────────────┐
│                                                               │
│  ┌─ Sandbox task-001 ──────────────────────────────────┐     │
│  │ Sandbox Agent SDK (HTTP :3000)                      │     │
│  │ Claude Code CLI (--dangerously-skip-permissions)    │     │
│  │ .claude/agents/ (researcher, coder, browser, etc.)  │     │
│  │ .mcp.json (browser-use, playwright)                 │     │
│  │ /workspace/ (user files) → /artifacts/ (results)    │     │
│  │ Python 3.12 + Node.js 24 + Chromium + Playwright    │     │
│  └─────────────────────────────────────────────────────┘     │
│                                                               │
│  ┌─ Sandbox task-002 ──────────────────────────────────┐     │
│  │ (identical isolated microVM)                        │     │
│  └─────────────────────────────────────────────────────┘     │
│                                                               │
│  Scale: E2B self-hosted on RU VPS for 152-ФЗ               │
└───────────────────────────────────────────────────────────────┘
```

---

## E2B Template Definition

```typescript
// e2b-template/template.ts
import { Template } from 'e2b'

export const template = Template()
  .fromNodeImage('24')
  .aptInstall([
    'python3.12', 'python3-pip',
    'chromium-browser',
    'curl', 'wget', 'git', 'jq',
    'libreoffice-calc', 'libreoffice-writer',
  ])
  .npmInstall('@anthropic-ai/claude-code@latest', { g: true })
  .run('npx playwright install chromium --with-deps')
  .run('pip3 install --break-system-packages pandas numpy matplotlib seaborn requests beautifulsoup4 lxml openpyxl python-docx')
  .run('curl -fsSL https://releases.rivet.dev/sandbox-agent/0.2.x/install.sh | sh')
  .copy('.claude/', '/workspace/.claude/')  // agents, skills, commands
  .copy('.mcp.json', '/workspace/.mcp.json')
  .run('mkdir -p /workspace /artifacts')
```

---

## Security Architecture

### Sandbox Isolation (E2B Firecracker)
- **Hardware-level** isolation (KVM): каждый sandbox = отдельное ядро Linux
- Нет cross-sandbox communication (hardware boundary)
- `--dangerously-skip-permissions` безопасен внутри Firecracker (sandbox не может выйти)
- Outbound network: allowed (HTTP/HTTPS для browser + LLM API)
- Inbound network: Sandbox Agent SDK port only (controlled access)

### Platform Security
- API auth: JWT sessions (Lucia Auth)
- Rate limiting: per-user, per-IP
- Input validation: Zod schemas
- File upload: type + size validation
- PII: user data on RU VPS
- HTTPS everywhere (TLS 1.3)

### Data Flow Security
```
User data (email, billing) → PostgreSQL on RU VPS (encrypted at rest)
Task content → sent to E2B sandbox → processed by Claude Code → destroyed after task
Artifacts → uploaded to MinIO on RU VPS → retained per plan
LLM calls → Claude API (stateless, no data retention by Anthropic)
```

---

## Scaling Strategy

| Phase | Users | Concurrent Sandboxes | Infrastructure |
|-------|-------|---------------------|----------------|
| MVP | 1K | 50 | 1 VPS + E2B managed |
| Growth | 5K | 200 | 1 VPS + E2B managed (scale plan) |
| Scale | 25K | 1000 | 2 VPS (HA) + E2B self-hosted RU |

### Scaling is Simple
- **Platform** (VPS): standard horizontal scaling, stateless API
- **Sandboxes** (E2B): pay-per-use, auto-scales. We don't manage infra.
- **Cost scales linearly** with tasks, no step-function infra costs

---

## MCP Configuration

```json
// .mcp.json (inside E2B sandbox template)
{
  "mcpServers": {
    "browser-use": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "https://api.browser-use.com/mcp",
        "--header",
        "X-Browser-Use-API-Key: ${BROWSER_USE_KEY}"
      ]
    }
  }
}
```

Phase 2 additions:
- `filesystem` MCP for enhanced file operations
- `web-search` MCP for direct web search without browser
- Custom MCP servers for RU-specific APIs (Яндекс, госуслуги, etc.)
