# Test Scenarios: МанусРУ (BDD)

## US-001: Submit a Task

### Happy Path
```gherkin
Scenario: Submit simple text task
  Given user "anna@test.ru" is logged in with "starter" plan
  And has 95 remaining tasks this month
  When she submits task "Собери информацию о рынке электромобилей в РФ"
  Then system returns estimated complexity "medium"
  And creates E2B sandbox within 500ms
  And task status changes to "creating_sandbox" → "executing"
  And first event appears in stream within 3 seconds
  And tasks_used increments by 1

Scenario: Submit task with file attachment
  Given user uploads "data.csv" (2MB)
  And submits "Проанализируй этот CSV"
  Then file is uploaded to MinIO within 5 seconds
  And file is injected into sandbox at /workspace/data.csv
  And Claude Code receives file path in prompt
```

### Error Handling
```gherkin
Scenario: Quota exceeded
  Given user has 0 remaining tasks
  When she tries to submit a task
  Then API returns 429 with message "Лимит исчерпан"
  And no sandbox is created
  And response includes upgrade_url

Scenario: File too large
  Given user uploads "huge.csv" (60MB)
  Then API returns 413 "Файл слишком большой. Максимум 50MB."
  And file is not stored

Scenario: E2B sandbox creation fails
  Given E2B API returns error
  Then system retries 3 times with exponential backoff
  And if all retries fail, task status = "failed"
  And user sees "Не удалось создать среду. Попробуйте позже."
  And task is NOT counted against quota
```

### Edge Cases
```gherkin
Scenario: Empty task text
  When user submits empty text
  Then API returns 400 "Опишите задачу"

Scenario: Very long task text
  When user submits 10,001 characters
  Then API returns 400 "Максимум 10,000 символов"

Scenario: Concurrent task limit
  Given user has 2 active sandboxes (starter limit = 2)
  When she submits another task
  Then API returns 429 "Достигнут лимит одновременных задач (2). Дождитесь завершения."
```

---

## US-002: Monitor Task Real-Time

### Happy Path
```gherkin
Scenario: Real-time event stream
  Given task "task-001" is executing
  When user opens WebSocket connection to /api/tasks/task-001/stream
  Then she receives events in order:
    | type | example_data |
    | agent_message | "Planning research approach..." |
    | tool_call | { tool: "Bash", input: "pip install pandas" } |
    | tool_result | { output: "Successfully installed" } |
    | subagent_spawn | { name: "researcher" } |
    | file_created | { path: "/artifacts/report.md" } |
  And events arrive within 100ms of sandbox generation

Scenario: Interrupt running task
  Given task is executing
  When user sends POST /api/tasks/task-001/interrupt
  Then Sandbox Agent SDK receives interrupt signal
  And partial artifacts are collected
  And sandbox is destroyed
  And task status = "interrupted"
```

### Error Handling
```gherkin
Scenario: WebSocket disconnection
  Given user is streaming events
  When WebSocket connection drops
  Then client auto-reconnects within 3 seconds
  And resumes event stream from last received sequence number
  And no events are lost

Scenario: Sandbox crashes mid-task
  Given task is executing
  When E2B sandbox crashes unexpectedly
  Then task status = "failed"
  And user receives error event: "Sandbox crashed unexpectedly"
  And any partial artifacts are preserved
  And task is NOT re-counted against quota
```

### Edge Cases
```gherkin
Scenario: Send follow-up message mid-task
  Given task is executing
  When user sends "Добавь раздел про Tesla"
  Then message is forwarded to Claude Code session
  And agent incorporates feedback
  And confirmation event appears in stream
```

---

## US-003: Receive Deliverables

### Happy Path
```gherkin
Scenario: Download generated files
  Given task "task-001" completed with artifacts [report.md, data.csv]
  When user views task result page
  Then she sees file list with names, sizes, types
  And report.md renders inline (preview)
  And she can download individual files
  And she can download all as task-001.zip

Scenario: Share result publicly
  Given task completed
  When user clicks "Поделиться" with expiration "7 days"
  Then system generates public URL (e.g., /shared/abc123)
  And URL is accessible without auth
  And URL expires after 7 days
```

### Edge Cases
```gherkin
Scenario: Large file preview
  Given artifact "data.csv" is 15MB
  Then it shows as download-only (no inline preview)
  And preview text says "Файл слишком большой для предпросмотра"

Scenario: Task completed with no artifacts
  Given Claude Code didn't create any files in /artifacts/
  Then task shows "Задача выполнена, но файлы не были созданы"
  And console output/agent messages are still visible
```

---

## US-004: Task Templates

### Happy Path
```gherkin
Scenario: Use research template
  Given user selects "Анализ конкурентов" template
  And fills: company="Bitrix24", industry="CRM"
  When she clicks "Запустить"
  Then task starts with pre-configured prompt including parallel research strategy
  And Claude Code CLAUDE.md includes subagent configs for research
  And task proceeds as normal
```

---

## US-005: Browser Automation

### Happy Path
```gherkin
Scenario: Web scraping task
  Given user submits "Собери цены на iPhone 16 с 5 магазинов"
  When Claude Code activates browser-use MCP
  Then browser navigates to retail websites
  And extracts price data
  And results appear as CSV in /artifacts/
  And each row includes source URL

Scenario: Screenshot stream
  Given browser automation is active
  Then screenshots are captured after each navigation
  And streamed as "screenshot" events to frontend
  And user sees visual progress
```

### Error Handling
```gherkin
Scenario: Website blocks bot
  Given target website returns 403
  Then Claude Code detects block
  And tries alternative approach (different user-agent, delay)
  And if still blocked, reports to user and skips this source
  And continues with other sources

Scenario: CAPTCHA encountered
  Given website shows CAPTCHA
  Then Claude Code reports "Обнаружена CAPTCHA, пропускаю сайт"
  And continues with remaining sources
```

---

## US-006: Wide Research (Parallel)

### Happy Path
```gherkin
Scenario: Parallel research with 5 agents
  Given user (Pro plan, limit=5) submits "Сравни 10 CRM для малого бизнеса"
  Then Claude Code creates plan with 5 parallel subtasks
  And spawns 5 Task workers
  And each worker researches 2 CRM systems
  And progress events stream: "Agent 1 completed", "Agent 2 completed"...
  And final merged report contains all 10 CRM comparisons
  And report has minimum 3 sources per CRM
  And duplicate sources are removed

Scenario: Partial completion on timeout
  Given 3 of 5 agents completed before timeout
  Then merged report includes 3 completed + note about 2 incomplete
  And user receives partial results
```

---

## US-007: Auth & Billing

### Happy Path
```gherkin
Scenario: Email registration
  Given user visits /register
  When she enters email, password (min 8 chars), name
  Then verification email is sent
  And after clicking link, account activates with Free plan
  And she can submit 3 tasks/day

Scenario: Upgrade to Pro
  Given user clicks "Pro — 2,990₽/мес"
  And completes ЮKassa payment
  Then plan upgrades immediately
  And quota resets to 500 tasks/month
  And Opus model access enabled
  And payment method saved for auto-renewal
```

### Error Handling
```gherkin
Scenario: Payment fails
  Given ЮKassa returns payment failure
  Then user sees "Оплата не прошла. Попробуйте другой способ."
  And plan remains unchanged
  And no charge is made

Scenario: Duplicate email registration
  Given email "anna@test.ru" already registered
  When someone tries to register with same email
  Then API returns 409 "Этот email уже зарегистрирован"
```

### Security
```gherkin
Scenario: Brute force login protection
  Given 5 failed login attempts from same IP in 5 minutes
  Then subsequent attempts return 429 "Слишком много попыток. Подождите 5 минут."

Scenario: Invalid session
  Given user's session token is expired
  When she makes API request
  Then returns 401 and redirects to /login
```

---

## US-008: Web App Builder

### Happy Path
```gherkin
Scenario: Generate landing page
  Given user submits "Создай лендинг для доставки цветов"
  Then Claude Code generates HTML/CSS/JS in sandbox
  And starts local server on port 8080
  And user sees live preview URL (via sandbox port forwarding)
  And preview is responsive and functional

Scenario: Iterative refinement
  Given preview is showing
  When user sends "Сделай кнопку заказа больше и красной"
  Then Claude Code modifies the HTML/CSS
  And preview updates
  And iteration count increments (max 5)

Scenario: Download result
  Given user is satisfied with result
  When she clicks "Скачать"
  Then all web files are packaged as ZIP
  And ZIP includes README with deployment instructions
```

### Edge Cases
```gherkin
Scenario: Max refinements reached
  Given user has used 5 refinement iterations
  When she requests another change
  Then agent responds "Достигнут лимит итераций (5). Скачайте результат и отредактируйте вручную."

Scenario: Preview URL after sandbox destroyed
  Given sandbox was destroyed (timeout or task complete)
  When user tries to access preview URL
  Then returns 404 "Превью больше недоступно. Скачайте ZIP."
```
