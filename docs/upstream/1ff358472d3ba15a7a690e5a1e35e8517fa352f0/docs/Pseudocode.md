# Pseudocode: МанусРУ

## Core Task Execution Flow

```pseudocode
FUNCTION executeTask(task: Task, user: User):
  task.status = "creating_sandbox"

  // 1. Create E2B sandbox from custom template
  sandbox = await e2b.Sandbox.create("manusru-agent", {
    envs: {
      ANTHROPIC_API_KEY: config.ANTHROPIC_API_KEY,
      CLAUDE_CODE_SUBAGENT_MODEL: getSubagentModel(user.plan),
      BROWSER_USE_KEY: config.BROWSER_USE_KEY,
    },
    timeoutMs: getTimeout(user.plan),
  })

  // 2. Inject user files into sandbox
  IF task.input_files:
    FOR EACH file IN task.input_files:
      content = await storageService.download(file.path)
      await sandbox.files.write("/workspace/" + file.name, content)

  // 3. Write task-specific CLAUDE.md
  claudeMd = generateClaudeMd(task, user)
  await sandbox.files.write("/workspace/CLAUDE.md", claudeMd)

  // 4. Install and start Sandbox Agent SDK server
  await sandbox.commands.run(
    "sandbox-agent server --no-token --host 0.0.0.0 --port 3000",
    { background: true }
  )
  await waitForReady(sandbox, port: 3000, timeout: 5000)

  // 5. Create Claude Code session via Sandbox Agent SDK
  agentClient = new SandboxAgentClient({
    baseUrl: sandbox.getUrl(3000),
  })

  session = await agentClient.createSession(task.id, {
    agent: "claude",
    permissionMode: "auto",  // --dangerously-skip-permissions
    cwd: "/workspace",
  })

  // 6. Send task prompt
  await agentClient.sendMessage(session.id, buildPrompt(task))

  // 7. Stream events to our API → frontend
  task.status = "executing"
  FOR AWAIT event IN agentClient.streamEvents(session.id):
    // Store event
    await taskEventRepo.create({
      task_id: task.id,
      type: event.type,
      data: event.data,
    })

    // Bridge to frontend WebSocket
    eventBus.emit("task:" + task.id, event)

    // Detect completion
    IF event.type == "session_end":
      BREAK

  // 8. Collect artifacts
  artifactFiles = await sandbox.commands.run("find /artifacts -type f")
  FOR EACH filePath IN artifactFiles.stdout.split("\n"):
    content = await sandbox.files.read(filePath)
    await storageService.upload(task.id, filePath, content)
    task.artifacts.push(filePath)

  // 9. Cleanup
  task.status = "completed"
  task.completed_at = now()
  await sandbox.kill()

  RETURN task


FUNCTION buildPrompt(task: Task) → string:
  prompt = task.input_text

  IF task.input_files:
    prompt += "\n\nFiles available in /workspace/:\n"
    FOR EACH file IN task.input_files:
      prompt += "- " + file.name + "\n"

  IF task.template:
    prompt = TEMPLATES[task.template].wrap(prompt)

  prompt += "\n\nSave all output files to /artifacts/"
  prompt += "\nRespond in Russian."

  RETURN prompt
```

## CLAUDE.md Generator (per task)

```pseudocode
FUNCTION generateClaudeMd(task: Task, user: User) → string:
  RETURN """
# МанусРУ Agent Context

## Your Role
You are МанусРУ AI Agent executing a user task autonomously.
Complete the task fully, save all deliverables to /artifacts/.

## Task
{task.input_text}

## Available Tools
- Bash: execute any shell command
- Read/Write: file operations
- Browser: use browser-use MCP for web browsing/scraping
- Task tool: spawn parallel subagents for independent subtasks

## Strategy
- For research tasks: use 3-5 parallel Task workers, each searching different sources
- For coding tasks: write code, test it, fix errors, deliver working result
- For browser tasks: use browser-use MCP tools
- For document tasks: generate files in appropriate formats

## Output
- Save ALL deliverables to /artifacts/
- Use descriptive filenames: report.md, data.csv, analysis.xlsx
- Include a summary.md with task overview and results

## Constraints
- Max parallel subagents: {getParallelLimit(user.plan)}
- Timeout: {getTimeout(user.plan) / 60000} minutes
- Language: Russian (for user-facing content)
"""
```

## Sandbox Agent Event Bridge

```pseudocode
// Server: Bridge SSE from Sandbox Agent SDK → WebSocket to frontend

CLASS EventBridge:
  FUNCTION startBridge(taskId: string, agentClient: SandboxAgentClient, sessionId: string):
    FOR AWAIT event IN agentClient.streamEvents(sessionId):
      // Normalize event format
      normalized = normalizeEvent(event)

      // Store in DB
      await taskEventRepo.create({
        task_id: taskId,
        type: normalized.type,
        data: normalized.data,
      })

      // Emit to WebSocket subscribers
      wsManager.broadcast("task:" + taskId, normalized)

  FUNCTION normalizeEvent(event: SandboxAgentEvent) → NormalizedEvent:
    SWITCH event.type:
      "assistant_message":
        RETURN { type: "agent_message", data: { text: event.content } }
      "tool_use":
        RETURN { type: "tool_call", data: { tool: event.name, input: event.input } }
      "tool_result":
        RETURN { type: "tool_result", data: { output: event.output } }
      "subagent_start":
        RETURN { type: "subagent_spawn", data: { name: event.agentName } }
      "error":
        RETURN { type: "error", data: { message: event.error } }


// Client (React hook)
FUNCTION useTaskStream(taskId: string):
  [events, setEvents] = useState([])
  [status, setStatus] = useState("pending")

  useEffect(() => {
    ws = new WebSocket("/api/tasks/" + taskId + "/stream")
    ws.onmessage = (msg) => {
      event = JSON.parse(msg.data)
      setEvents(prev => [...prev, event])
      IF event.type == "task_complete":
        setStatus("completed")
    }
    RETURN () => ws.close()
  }, [taskId])

  RETURN { events, status, sendMessage, interrupt }
```

## Task Templates

```pseudocode
CONST TEMPLATES = {
  "research": {
    name: "Исследование и анализ",
    description: "Параллельный сбор информации из множества источников",
    wrap: (userInput) => """
      Research task: ${userInput}

      Strategy:
      1. Plan research approach - identify 5-8 key subtopics
      2. Use Task tool to spawn parallel research subagents (one per subtopic)
      3. Each subagent: search web, extract key facts, save to /workspace/research/
      4. Synthesize all findings into comprehensive report
      5. Save: /artifacts/report.md, /artifacts/sources.md, /artifacts/data.csv (if applicable)

      Quality: cite sources, rate confidence, flag contradictions.
    """
  },

  "code": {
    name: "Генерация кода",
    wrap: (userInput) => """
      Coding task: ${userInput}

      Strategy:
      1. Plan the implementation (architecture, files, dependencies)
      2. Write code iteratively (implement → test → fix)
      3. Ensure code runs successfully in this sandbox
      4. Save: /artifacts/ (all source files + README.md with setup instructions)
    """
  },

  "browse": {
    name: "Сбор данных с сайтов",
    wrap: (userInput) => """
      Browser data collection: ${userInput}

      Strategy:
      1. Use browser-use MCP to navigate target websites
      2. Extract structured data (tables, prices, text)
      3. Handle pagination, dynamic content, popups
      4. Compile into structured format
      5. Save: /artifacts/data.csv, /artifacts/screenshots/ (key pages)
    """
  },

  "webapp": {
    name: "Создание веб-приложения",
    wrap: (userInput) => """
      Web app building: ${userInput}

      Strategy:
      1. Design the UI layout and user flow
      2. Generate responsive HTML/CSS/JS (single-page or multi-page)
      3. Add interactivity with vanilla JS or lightweight framework
      4. Test in sandbox browser
      5. Save: /artifacts/ (all web files, ready to deploy)
      6. Start a local server: python3 -m http.server 8080 --directory /artifacts/
    """
  },

  "document": {
    name: "Создание документов",
    wrap: (userInput) => """
      Document creation: ${userInput}

      Strategy:
      1. Research topic if needed (use parallel subagents)
      2. Create outline/structure
      3. Write content with proper formatting
      4. Save: /artifacts/ (markdown, or convert to docx/pdf if requested)
    """
  }
}
```

## E2B Template Build

```pseudocode
// E2B custom template: pre-installs everything Claude Code needs

TEMPLATE manusru-agent:
  FROM: e2b/base (Node 24)

  APT_INSTALL:
    - python3.12, python3-pip
    - chromium-browser
    - curl, wget, git, jq
    - libreoffice-calc, libreoffice-writer

  NPM_INSTALL_GLOBAL:
    - @anthropic-ai/claude-code@latest
    - playwright@latest

  PIP_INSTALL:
    - pandas, numpy, matplotlib, seaborn
    - requests, beautifulsoup4, lxml
    - openpyxl, python-docx
    - browser-use[cli]

  BINARY_INSTALL:
    - sandbox-agent (from releases.rivet.dev)

  PLAYWRIGHT:
    - npx playwright install chromium --with-deps

  FILES:
    /workspace/.claude/agents/researcher.md    → parallel research subagent
    /workspace/.claude/agents/coder.md         → code generation subagent
    /workspace/.claude/agents/browser-agent.md → browser automation subagent
    /workspace/.claude/agents/reviewer.md      → quality check subagent
    /workspace/.claude/agents/writer.md        → document generation subagent
    /workspace/.claude/commands/research.md    → /research command
    /workspace/.claude/commands/browse.md      → /browse command
    /workspace/.claude/commands/build.md       → /build command
    /workspace/.mcp.json                       → MCP server configs

  DIRS:
    /workspace/
    /artifacts/

  BUILD:
    cpuCount: 2, memoryMB: 2048
```

## Data Flow

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   Web UI     │────→│  API Gateway │────→│ Task Service  │
│  (Next.js)   │←────│  (Fastify)   │←────│              │
│  WebSocket   │     │              │     │ Billing check│
└──────────────┘     └──────────────┘     └──────┬───────┘
                                                  │
                                           ┌──────┴───────┐
                                           │ Sandbox      │
                                           │ Lifecycle    │
                                           │ Manager      │
                                           └──────┬───────┘
                                                  │ E2B SDK
                                                  ↓
                     ┌─────────────────────────────────────────┐
                     │  E2B Firecracker microVM                │
                     │  ┌───────────────────────────────────┐  │
                     │  │ Sandbox Agent SDK (HTTP :3000)    │  │
                     │  │  ↕                                │  │
                     │  │ Claude Code CLI                   │  │
                     │  │  ├─ Bash, Read, Write tools       │  │
                     │  │  ├─ Task tool (parallel workers)  │  │
                     │  │  ├─ .claude/agents/ (subagents)   │  │
                     │  │  └─ MCP: browser-use, etc.        │  │
                     │  │                                   │  │
                     │  │ /workspace/  ←→  /artifacts/      │  │
                     │  └───────────────────────────────────┘  │
                     └─────────────────────────────────────────┘
                                                  │ SSE events
                                                  ↓
                     ┌──────────────┐     ┌──────────────┐
                     │ Event Bridge │────→│ WebSocket    │────→ Frontend
                     └──────────────┘     │ Manager      │
                                          └──────────────┘
                     ┌──────────────┐     ┌──────────────┐
                     │ PostgreSQL   │     │ MinIO        │
                     │ Redis        │     │ (artifacts)  │
                     └──────────────┘     └──────────────┘
```
