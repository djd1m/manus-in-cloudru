# Pseudocode: api-core

## 1. Fastify Server Setup

```
FUNCTION createServer(config: ServerConfig): FastifyInstance
  app = Fastify({
    logger: pino({ level: config.logLevel }),
    genReqId: () => uuid(),
  })

  // Plugins
  REGISTER @fastify/cors WITH {
    origin: config.corsOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'OPTIONS'],
  }

  REGISTER @fastify/websocket WITH {
    options: { maxPayload: 1MB },
  }

  // Services (singleton scope)
  taskStore    = new InMemoryTaskStore()
  wsManager    = new WebSocketManager(taskStore)
  rateLimiter  = new RateLimiter({ windowMs: 60_000, max: 10 })
  sandboxMgr   = new SandboxManager(sandboxConfig, E2BSandbox, app.log)

  // Routes
  REGISTER taskRoutes(taskStore, wsManager, rateLimiter, sandboxMgr)
  REGISTER healthRoutes()

  // Graceful shutdown
  ON app.close():
    wsManager.closeAll()
    // Active sandboxes are destroyed by SandboxManager.createAndExecute finally block

  RETURN app

FUNCTION main()
  app = createServer(loadConfig())
  TRY
    await app.listen({ port: config.port, host: '0.0.0.0' })
    app.log.info({ port: config.port }, 'API server started')
  CATCH error
    app.log.error({ error }, 'Failed to start server')
    process.exit(1)
```

---

## 2. Task Creation Flow

```
ROUTE POST /api/tasks
  HANDLER createTaskHandler(req, reply)

  // Step 1: Validate input
  body = CreateTaskSchema.parse(req.body)
    IF validation fails → reply 400 { error: 'VALIDATION_ERROR', details: zodIssues }

  // Step 2: Rate limit check
  clientId = req.ip  // MVP: IP-based; production: userId from session
  IF rateLimiter.isExceeded(clientId)
    retryAfter = rateLimiter.getRetryAfter(clientId)
    reply.header('Retry-After', retryAfter)
    → reply 429 { error: 'RATE_LIMIT_EXCEEDED', retryAfterMs: retryAfter * 1000 }

  rateLimiter.increment(clientId)

  // Step 3: Create task record
  taskId = uuid()
  task = {
    id:          taskId,
    text:        body.text,
    files:       body.files.map(f => ({ name: f.name, content: base64Decode(f.content) })),
    plan:        body.plan,
    status:      'pending',
    createdAt:   new Date(),
    completedAt: null,
    error:       null,
    sessionId:   null,   // filled when sandbox starts
    eventBuffer: [],     // stores events for late WebSocket subscribers
  }
  taskStore.set(taskId, task)

  app.log.info({ taskId, plan: body.plan, fileCount: body.files.length }, 'Task created')

  // Step 4: Launch sandbox execution (non-blocking)
  setImmediate(() => executeTask(taskId, task, sandboxMgr, wsManager, taskStore, app.log))

  → reply 201 { taskId, status: 'pending', createdAt: task.createdAt }


ASYNC FUNCTION executeTask(taskId, task, sandboxMgr, wsManager, taskStore, log)
  taskStore.updateStatus(taskId, 'running')
  wsManager.broadcast(taskId, { type: 'status_changed', data: { status: 'running' }, timestamp: Date.now() })

  TRY
    taskInput = {
      taskId,
      text:  task.text,
      files: task.files,
    }

    FOR EACH event IN sandboxMgr.createAndExecute(taskInput, task.plan)
      // Buffer event for late subscribers (cap at 500)
      IF taskStore.getEventBuffer(taskId).length < 500
        taskStore.appendEvent(taskId, event)

      // Fan-out to connected WebSocket clients
      wsManager.broadcast(taskId, event)

      IF event.type === 'task_complete'
        taskStore.updateStatus(taskId, 'completed')
        taskStore.setCompletedAt(taskId, new Date())
        BREAK

    log.info({ taskId, durationMs: Date.now() - task.createdAt.getTime() }, 'Task completed')

  CATCH error IF error IS SandboxError
    log.error({ taskId, error: error.message, code: error.code }, 'Sandbox error')
    taskStore.updateStatus(taskId, 'failed')
    taskStore.setError(taskId, error.message)
    wsManager.broadcast(taskId, { type: 'error', data: { message: error.message }, timestamp: Date.now() })

  CATCH error
    log.error({ taskId, error }, 'Unexpected task execution error')
    taskStore.updateStatus(taskId, 'failed')
    taskStore.setError(taskId, 'Internal error')
    wsManager.broadcast(taskId, { type: 'error', data: { message: 'Внутренняя ошибка' }, timestamp: Date.now() })

  FINALLY
    wsManager.closeTaskSockets(taskId)
```

---

## 3. WebSocket Manager

```
CLASS WebSocketManager
  // Map<taskId, Set<WebSocket>>
  private subscribers: Map<string, Set<WebSocket>> = new Map()

  FUNCTION subscribe(taskId: string, ws: WebSocket): void
    IF NOT subscribers.has(taskId)
      subscribers.set(taskId, new Set())
    subscribers.get(taskId).add(ws)

    // Remove on close
    ws.on('close', () => this.unsubscribe(taskId, ws))

  FUNCTION unsubscribe(taskId: string, ws: WebSocket): void
    subscribers.get(taskId)?.delete(ws)
    IF subscribers.get(taskId)?.size === 0
      subscribers.delete(taskId)

  FUNCTION broadcast(taskId: string, event: SandboxEvent): void
    sockets = subscribers.get(taskId) ?? empty set
    payload = JSON.stringify(event)
    FOR EACH ws IN sockets
      IF ws.readyState === OPEN
        ws.send(payload)
        // fire and forget — no await

  FUNCTION closeTaskSockets(taskId: string): void
    sockets = subscribers.get(taskId) ?? empty set
    FOR EACH ws IN sockets
      ws.close(1000, 'Task finished')
    subscribers.delete(taskId)

  FUNCTION closeAll(): void
    FOR EACH taskId IN subscribers.keys()
      this.closeTaskSockets(taskId)


ROUTE WS /api/tasks/:id/stream
  HANDLER streamHandler(connection, req)
    taskId = req.params.id
    ws     = connection.socket

    // Validate taskId is UUID
    IF NOT isUUID(taskId)
      ws.close(4000, 'Invalid task ID')
      RETURN

    task = taskStore.get(taskId)
    IF NOT task
      ws.close(4004, 'Task not found')
      RETURN

    // If task already finished, replay buffer and close
    IF task.status IN ['completed', 'failed', 'interrupted']
      FOR EACH event IN task.eventBuffer
        ws.send(JSON.stringify(event))
      ws.close(1000, 'Task already finished')
      RETURN

    // Register as live subscriber
    wsManager.subscribe(taskId, ws)

    // Replay buffered events so far (for reconnects)
    FOR EACH event IN task.eventBuffer
      IF ws.readyState === OPEN
        ws.send(JSON.stringify(event))

    app.log.debug({ taskId, remoteAddress: req.ip }, 'WebSocket connected')

    ws.on('close', (code) =>
      app.log.debug({ taskId, code }, 'WebSocket disconnected')
    )
```

---

## 4. Rate Limiter Middleware

```
CLASS RateLimiter
  private windows: Map<string, { count: number; windowStart: number }>
  private readonly windowMs: number   // 60_000
  private readonly maxRequests: number  // 10

  FUNCTION isExceeded(clientId: string): boolean
    now    = Date.now()
    window = windows.get(clientId)

    IF NOT window OR (now - window.windowStart) >= windowMs
      // Start fresh window
      windows.set(clientId, { count: 0, windowStart: now })
      RETURN false

    RETURN window.count >= maxRequests

  FUNCTION increment(clientId: string): void
    now    = Date.now()
    window = windows.get(clientId)

    IF NOT window OR (now - window.windowStart) >= windowMs
      windows.set(clientId, { count: 1, windowStart: now })
    ELSE
      window.count++

  FUNCTION getRetryAfter(clientId: string): number
    // Returns seconds until window resets
    window = windows.get(clientId)
    IF NOT window RETURN 0
    elapsed = Date.now() - window.windowStart
    RETURN Math.ceil((windowMs - elapsed) / 1000)

  // Cleanup stale entries (call periodically, e.g. every 5 min)
  FUNCTION cleanup(): void
    now = Date.now()
    FOR EACH [clientId, window] IN windows
      IF (now - window.windowStart) >= windowMs * 2
        windows.delete(clientId)
```

---

## 5. In-Memory Task Store (MVP)

```
TYPE TaskRecord = {
  id:          string
  text:        string
  files:       Array<{ name: string; content: Buffer }>
  plan:        PlanTier
  status:      TaskStatus           // 'pending' | 'running' | 'completed' | 'failed' | 'interrupted'
  createdAt:   Date
  completedAt: Date | null
  error:       string | null
  sessionId:   string | null        // Sandbox Agent session ID, set when sandbox starts
  eventBuffer: SandboxEvent[]       // Capped at MAX_EVENT_BUFFER = 500
}

CLASS InMemoryTaskStore
  private tasks: Map<string, TaskRecord> = new Map()

  FUNCTION set(id: string, task: TaskRecord): void
    tasks.set(id, task)

  FUNCTION get(id: string): TaskRecord | undefined
    RETURN tasks.get(id)

  FUNCTION updateStatus(id: string, status: TaskStatus): void
    task = tasks.get(id)
    IF task → task.status = status

  FUNCTION setError(id: string, message: string): void
    task = tasks.get(id)
    IF task → task.error = message

  FUNCTION setCompletedAt(id: string, date: Date): void
    task = tasks.get(id)
    IF task → task.completedAt = date

  FUNCTION setSessionId(id: string, sessionId: string): void
    task = tasks.get(id)
    IF task → task.sessionId = sessionId

  FUNCTION appendEvent(id: string, event: SandboxEvent): void
    task = tasks.get(id)
    IF task AND task.eventBuffer.length < MAX_EVENT_BUFFER
      task.eventBuffer.push(event)

  FUNCTION getEventBuffer(id: string): SandboxEvent[]
    RETURN tasks.get(id)?.eventBuffer ?? []

  // NOTE: No eviction in MVP. In production: TTL-based eviction or Prisma persistence.
```

---

## 6. Interrupt & Send Message Handlers

```
ROUTE POST /api/tasks/:id/interrupt
  task = taskStore.get(req.params.id)
  IF NOT task → reply 404

  IF task.status !== 'running'
    → reply 409 { error: 'TASK_NOT_RUNNING', status: task.status }

  // The SandboxAgentClient is held by the running executeTask coroutine.
  // We signal interruption via the task store; executeTask checks it.
  taskStore.updateStatus(task.id, 'interrupted')

  // Additionally, directly interrupt via Sandbox Agent if sessionId is available
  IF task.sessionId
    TRY
      agentClient = sandboxMgr.getAgentClient(task.id)  // lookup from active sessions map
      await agentClient.interrupt(task.sessionId)
    CATCH error
      app.log.warn({ taskId: task.id, error }, 'Direct interrupt failed, status updated anyway')

  wsManager.broadcast(task.id, { type: 'status_changed', data: { status: 'interrupted' }, timestamp: Date.now() })
  → reply 200 { taskId: task.id, status: 'interrupted' }


ROUTE POST /api/tasks/:id/message
  body = SendMessageSchema.parse(req.body)
  task = taskStore.get(req.params.id)
  IF NOT task → reply 404

  IF task.status !== 'running'
    → reply 409 { error: 'TASK_NOT_RUNNING', status: task.status }

  IF NOT task.sessionId
    → reply 409 { error: 'SESSION_NOT_READY' }

  TRY
    agentClient = sandboxMgr.getAgentClient(task.id)
    await agentClient.sendMessage(task.sessionId, body.text)
    → reply 200 { taskId: task.id, accepted: true }
  CATCH error
    app.log.error({ taskId: task.id, error }, 'Failed to send message to agent')
    → reply 500 { error: 'MESSAGE_SEND_FAILED' }
```

---

## 7. Health Check

```
ROUTE GET /health
  → reply 200 {
    status:    'ok',
    uptime:    process.uptime(),
    timestamp: new Date().toISOString(),
  }
```

---

## 8. Task Deletion

```
ROUTE DELETE /api/tasks/:id
  HANDLER deleteTaskHandler(req, reply)

  // Step 1: Validate task ID
  taskId = TaskIdParamSchema.parse(req.params.id)
    IF validation fails → reply 400 { error: 'INVALID_TASK_ID' }

  // Step 2: Fetch task
  task = taskRepository.findById(taskId)
  IF NOT task → reply 404 { error: 'TASK_NOT_FOUND' }

  // Step 3: Ownership check
  IF task.userId !== req.user.id
    → reply 403 { error: 'FORBIDDEN' }

  // Step 4: Active task guard
  IF task.status IN ['executing', 'creating_sandbox']
    → reply 409 { error: 'TASK_ACTIVE', status: task.status }

  // Step 5: Delete
  taskRepository.delete(taskId)

  app.log.info({ taskId, userId: req.user.id }, 'Task deleted')

  → reply 204
```
