# Specification: МанусРУ

## User Stories & Acceptance Criteria

### US-001: Submit a Task
**As a** user **I want to** describe a task **So that** Claude Code executes it autonomously

```gherkin
Scenario: Submit text task
  Given I am logged in with remaining quota
  When I type "Собери информацию о рынке электромобилей в РФ"
  And click "Запустить"
  Then system estimates complexity (simple/medium/complex)
  And creates E2B sandbox from manusru template (<500ms)
  And starts Claude Code session via Sandbox Agent SDK
  And I see real-time event stream within 3 seconds

Scenario: Submit task with file
  Given I type "Проанализируй этот CSV"
  And upload a .csv file (max 50MB)
  Then file upload completes within 10 seconds
  And file is injected into sandbox /workspace/
  And Claude Code receives file path in prompt
  And begins processing

Scenario: Quota exceeded
  Given I used all monthly tasks
  When I try to submit
  Then I see "Лимит исчерпан. Обновите план."
  And link to upgrade
```

### US-002: Monitor Task in Real-Time
**As a** user **I want to** see what the agent is doing **So that** I can verify progress

```gherkin
Scenario: Live event stream
  Given my task is executing
  When I open task detail page
  Then I see real-time events via WebSocket:
    | Event Type | Display |
    | agent_message | Claude's reasoning/plan |
    | tool_call | "Running: pip install pandas" |
    | tool_result | Command output |
    | subagent_spawn | "Запущен параллельный агент: researcher" |
    | file_created | "Создан файл: report.md" |
  And console output streams live

Scenario: Interrupt task
  Given task is executing
  When I click "Остановить"
  Then Sandbox Agent SDK sends interrupt
  And partial results are saved
  And sandbox is destroyed

Scenario: Send follow-up mid-task
  Given task is executing
  When I type "Добавь ещё раздел про Tesla"
  Then message is sent to Claude Code session
  And agent incorporates feedback
```

### US-003: Receive Deliverables
```gherkin
Scenario: Download files
  Given task completed
  Then I see list of files from /artifacts/
  And can preview markdown/HTML/images inline
  And download individual or ZIP
  And files retained 30 days (paid) / 7 days (free)

Scenario: Share result
  When I click "Поделиться"
  Then public URL generated (read-only, expirable)

Scenario: Large file handling
  Given artifact is >10MB
  Then it shows as download-only (no inline preview)
```

### US-004: Use Task Templates
```gherkin
Scenario: Select template
  Given I click "Шаблоны"
  Then I see: Research, Code, Browser, Web App, Document, Data
  When I select "Анализ конкурентов"
  And fill variables (company, industry)
  Then task starts with optimized Claude Code prompt + pre-configured subagents
```

### US-005: Browser Automation
```gherkin
Scenario: Web scraping
  Given I submit "Собери цены на iPhone 16 с 5 магазинов"
  Then Claude Code activates browser-use MCP
  And navigates to relevant sites
  And extracts structured data
  And compiles into table with source URLs

Scenario: Screenshot feedback
  Given browser-use is active
  Then screenshots stream to frontend
  And Claude Code uses vision for decisions
```

### US-006: Wide Research (Parallel)
```gherkin
Scenario: Parallel research
  Given I submit "Сравни 10 CRM для малого бизнеса"
  Then Claude Code spawns parallel Task workers (up to plan limit)
  And each worker researches independently
  And results stream as workers complete
  And final merged report (Markdown) is delivered
  And report has minimum 3 sources per subtopic
  And duplicate sources removed

Scenario: Partial completion on timeout
  Given 3 of 5 agents completed before task timeout
  Then merged report includes completed results
  And notes which subtopics were not finished
  And user receives partial results
```

### US-007: Auth & Billing
```gherkin
Scenario: Register
  Given I enter email + password
  Then account created with Free plan (3 tasks/day, Sonnet model)

Scenario: Upgrade
  Given I click "Pro — 2,990₽/мес"
  And pay via ЮKassa
  Then plan upgrades, quota resets, Opus access enabled
```

### US-008: Web App Builder
```gherkin
Scenario: Generate web app
  Given I submit "Создай лендинг для доставки цветов"
  Then Claude Code generates HTML/CSS/JS in sandbox
  And starts local server in sandbox
  And I see live preview via sandbox port forwarding
  And I can send feedback ("Сделай кнопку больше") — max 5 iterations
  And download final code as ZIP
  And preview URL available only while sandbox is active
```

---

## Data Model

```
User {
  id: UUID, email: String, name: String, password_hash: String,
  plan: Enum(free/starter/pro/business),
  tasks_used_this_month: Int,
  created_at: DateTime
}

Task {
  id: UUID, user_id: FK→User,
  input_text: Text, input_files: JSON,
  template: String (nullable),
  status: Enum(pending/creating_sandbox/executing/completed/failed/interrupted),
  complexity: Enum(simple/medium/complex),
  sandbox_id: String (E2B sandbox ID),
  session_id: String (Sandbox Agent session ID),
  artifacts: JSON (file paths in MinIO),
  events: JSON (stored event log),
  tokens_used: Int,
  started_at: DateTime, completed_at: DateTime,
  error: Text (nullable)
}

TaskEvent {
  id: UUID, task_id: FK→Task,
  sequence: Int,
  type: Enum(agent_message/tool_call/tool_result/subagent/file/screenshot/error),
  data: JSON,
  created_at: DateTime
}

Subscription {
  id: UUID, user_id: FK→User,
  plan: Enum, status: Enum(active/cancelled/past_due),
  payment_id: String (ЮKassa),
  current_period_end: DateTime
}

SharedResult {
  id: UUID, task_id: FK→Task,
  public_token: String, expires_at: DateTime
}
```

---

## API Contracts

```
POST /api/tasks          → { task_id, estimated_complexity }
GET  /api/tasks/:id      → { task, events }
POST /api/tasks/:id/interrupt
POST /api/tasks/:id/message  → { message: string } (send to agent mid-task)
DELETE /api/tasks/:id        → 204 (delete non-active task, ownership check)
WS   /api/tasks/:id/stream   → SSE bridge from Sandbox Agent SDK

POST /api/auth/register, /login, /oauth/:provider
GET  /api/billing/usage
POST /api/billing/subscribe → { payment_url }
POST /api/billing/webhook   (ЮKassa callback)
```

---

## UI Layout

### Dashboard
```
┌──────────────────────────────────────────────────┐
│ МанусРУ                    [Pro] [47/500] [⚙️]    │
├──────────────────────────────────────────────────┤
│ ┌──────────────────────────────────────────────┐ │
│ │ 💬 Что нужно сделать?              [📎] [▶] │ │
│ │ [Шаблоны▼] [Пошаговый☐] [Модель: Авто▼]    │ │
│ └──────────────────────────────────────────────┘ │
│ 📋 Активные (2)                                  │
│  🔄 Анализ CRM рынка...   [3 мин] [⏹]          │
│  🔄 Парсинг цен Ozon...   [1 мин] [⏹]          │
│ 📂 История                                       │
│  ✅ Отчёт электромобили    [📥] [🔗]             │
│  ✅ Лендинг цветы          [👁] [📥]             │
└──────────────────────────────────────────────────┘
```

### Task Execution
```
┌──────────────────────────────────────────────────┐
│ ← Анализ CRM              [💬 Сообщить] [⏹]     │
├───────────────────────┬──────────────────────────┤
│ 📋 Agent Thoughts     │ 🖥 Preview/Output         │
│                       │                          │
│ 🤔 Planning...        │ [Live screenshot]        │
│ "Буду использовать 5  │                          │
│  параллельных агентов" │                          │
│                       │──────────────────────────│
│ ⚡ Spawned: researcher │ 📊 Console               │
│ ⚡ Spawned: researcher │ > Researching Bitrix24   │
│ ⚡ Spawned: researcher │ > Found 3 plans          │
│ ✅ Agent 1 done       │ > Writing comparison...  │
│ ✅ Agent 2 done       │                          │
│ 📝 Merging results... │ 📎 Files                  │
│ ✅ report.md created  │ report.md (12KB) [📥]    │
│                       │ data.csv (3KB) [📥]      │
└───────────────────────┴──────────────────────────┘
```
