# Pseudocode: Sandbox Lifecycle

## SandboxManager

```pseudocode
CLASS SandboxManager:
  CONSTRUCTOR(config: SandboxConfig, logger: Logger)

  ASYNC createAndExecute(task: TaskInput, plan: UserPlan) → AsyncIterable<SandboxEvent>:
    sandbox = null
    TRY:
      // 1. Create sandbox
      sandbox = await e2b.Sandbox.create("manusru-agent", {
        envs: {
          ANTHROPIC_API_KEY: config.anthropicApiKey,
          BROWSER_USE_KEY: config.browserUseKey,
        },
        timeoutMs: plan.timeoutMs,
      })

      // 2. Inject user files
      FOR EACH file IN task.files:
        await sandbox.files.write("/workspace/" + file.name, file.content)

      // 3. Write task CLAUDE.md
      claudeMd = claudeMdGenerator.generate(task, plan)
      await sandbox.files.write("/workspace/CLAUDE.md", claudeMd)

      // 4. Start Sandbox Agent SDK
      await sandbox.commands.run(
        "sandbox-agent server --no-token --host 0.0.0.0 --port 3000",
        { background: true }
      )
      await this.waitForReady(sandbox, 3000, 5000)

      // 5. Create session + send prompt
      agentClient = new SandboxAgentClient(sandbox.getUrl(3000))
      session = await agentClient.createSession({
        permissionMode: "auto",
        cwd: "/workspace",
      })
      await agentClient.sendMessage(session.id, task.prompt)

      // 6. Stream events (yield normalized)
      FOR AWAIT rawEvent IN agentClient.streamEvents(session.id):
        normalized = eventNormalizer.normalize(rawEvent)
        YIELD normalized
        IF normalized.type == "task_complete":
          BREAK

      // 7. Collect artifacts
      artifacts = await artifactCollector.collect(sandbox)
      YIELD { type: "artifacts_ready", data: { files: artifacts } }

    CATCH error:
      YIELD { type: "error", data: { message: error.message } }
      throw error

    FINALLY:
      IF sandbox:
        await sandbox.kill()

  ASYNC waitForReady(sandbox, port, timeoutMs):
    deadline = Date.now() + timeoutMs
    WHILE Date.now() < deadline:
      TRY:
        response = await fetch(sandbox.getUrl(port) + "/health")
        IF response.ok: RETURN
      CATCH: // not ready yet
      await sleep(200)
    THROW new SandboxError("Agent SDK failed to start", "AGENT_SDK_TIMEOUT")
```

## SandboxAgentClient

```pseudocode
CLASS SandboxAgentClient:
  CONSTRUCTOR(baseUrl: string)

  ASYNC createSession(config) → Session:
    response = await fetch(baseUrl + "/sessions", {
      method: "POST",
      body: JSON.stringify({
        agent: "claude",
        permission_mode: config.permissionMode,
        cwd: config.cwd,
      }),
    })
    RETURN response.json()

  ASYNC sendMessage(sessionId, message) → void:
    await fetch(baseUrl + "/sessions/" + sessionId + "/messages", {
      method: "POST",
      body: JSON.stringify({ message }),
    })

  ASYNC* streamEvents(sessionId) → AsyncIterable<RawAgentEvent>:
    response = await fetch(baseUrl + "/sessions/" + sessionId + "/events", {
      headers: { Accept: "text/event-stream" },
    })
    FOR AWAIT chunk IN parseSSE(response.body):
      YIELD JSON.parse(chunk.data)

  ASYNC interrupt(sessionId) → void:
    await fetch(baseUrl + "/sessions/" + sessionId + "/interrupt", {
      method: "POST",
    })
```

## EventNormalizer

```pseudocode
FUNCTION normalize(raw: RawAgentEvent) → SandboxEvent:
  SWITCH raw.type:
    "assistant_message":
      RETURN { type: "agent_message", data: { text: raw.content } }
    "tool_use":
      RETURN { type: "tool_call", data: { tool: raw.name, input: raw.input } }
    "tool_result":
      RETURN { type: "tool_result", data: { output: truncate(raw.output, 10000) } }
    "subagent_start":
      RETURN { type: "subagent_spawn", data: { name: raw.agentName } }
    "file_write":
      IF raw.path.startsWith("/artifacts/"):
        RETURN { type: "file_created", data: { path: raw.path, size: raw.size } }
    "session_end":
      RETURN { type: "task_complete", data: {} }
    "error":
      RETURN { type: "error", data: { message: raw.error, code: raw.code } }
    DEFAULT:
      RETURN { type: "unknown", data: raw }
```

## ArtifactCollector

```pseudocode
CLASS ArtifactCollector:
  ASYNC collect(sandbox) → Artifact[]:
    result = await sandbox.commands.run("find /artifacts -type f -printf '%p\\t%s\\n'")
    IF NOT result.stdout.trim(): RETURN []

    artifacts = []
    FOR EACH line IN result.stdout.trim().split("\n"):
      [path, size] = line.split("\t")
      content = await sandbox.files.read(path)
      artifacts.push({
        path: path.replace("/artifacts/", ""),
        size: parseInt(size),
        content: content,
      })
    RETURN artifacts
```
