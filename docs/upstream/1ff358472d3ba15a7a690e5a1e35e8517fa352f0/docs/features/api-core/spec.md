# Feature Spec: api-core

## Overview

Fastify 5 HTTP/WebSocket API server — точка входа платформы МанусРУ.
Принимает задачи от frontend, запускает sandbox через `@manusru/sandbox`,
транслирует события агента через WebSocket и управляет жизненным циклом задач.

**INVEST Score:** 82 / 100 — READY

---

## Scope

### In Scope (MVP)
- REST endpoints для управления задачами
- WebSocket-стриминг событий из sandbox
- Rate limiting (10 задач/мин/пользователь, in-memory, MVP)
- Zod-валидация на всех входных данных
- Health check endpoint
- CORS-конфигурация
- Pino structured logging
- Интеграция с `@manusru/sandbox` (SandboxManager, SandboxAgentClient)
- In-memory task store (MVP, без БД)

### Out of Scope (MVP)
- Auth (Lucia Auth — отдельная фича)
- Billing / quota enforcement beyond rate limit
- File upload multipart (отдельная фича)
- Persistence (Prisma — фича `db-core`)
- MinIO artifact upload (фича `artifact-storage`)

---

## Endpoints

### POST /api/tasks

Создать новую задачу и запустить sandbox.

**Request body:**
```json
{
  "text": "string (1–10000 chars)",
  "files": [
    { "name": "string", "content": "base64 string" }
  ],
  "plan": "free | starter | pro | business"
}
```

**Response 201:**
```json
{
  "taskId": "uuid",
  "status": "pending",
  "createdAt": "ISO8601"
}
```

**Errors:**
- `400` — validation error (Zod)
- `429` — rate limit exceeded (10 tasks/min/user)

---

### GET /api/tasks/:id

Получить текущий статус задачи.

**Response 200:**
```json
{
  "taskId": "uuid",
  "status": "pending | running | completed | failed | interrupted",
  "createdAt": "ISO8601",
  "completedAt": "ISO8601 | null",
  "error": "string | null"
}
```

**Errors:**
- `404` — task not found

---

### POST /api/tasks/:id/interrupt

Прервать выполнение задачи.

**Response 200:**
```json
{ "taskId": "uuid", "status": "interrupted" }
```

**Errors:**
- `404` — task not found
- `409` — task is not in running state

---

### POST /api/tasks/:id/message

Отправить follow-up сообщение агенту в рамках текущей задачи.

**Request body:**
```json
{ "text": "string (1–10000 chars)" }
```

**Response 200:**
```json
{ "taskId": "uuid", "accepted": true }
```

**Errors:**
- `404` — task not found
- `409` — task is not in running state

---

### DELETE /api/tasks/:id

Удалить задачу. Нельзя удалить активную задачу (executing, creating_sandbox).

**Response 204:** No content (success)

**Errors:**
- `400` — invalid task ID
- `403` — no access (ownership check)
- `404` — task not found
- `409` — task is active (executing/creating_sandbox)

---

### WS /api/tasks/:id/stream

WebSocket-подключение для получения событий задачи в реальном времени.

**Protocol:** JSON messages, одно сообщение = один `SandboxEvent`

**Event types:**
```
agent_message     — текстовое сообщение агента
tool_call         — вызов инструмента (Bash, Read, Write, etc.)
tool_result       — результат вызова инструмента
subagent_spawn    — запуск субагента (Task tool)
file_created      — создан файл в /artifacts/
task_complete     — задача завершена успешно
artifacts_ready   — список собранных артефактов
error             — ошибка выполнения
```

**Connection states:**
- Если задача ещё не запущена: WebSocket держится открытым, события поступают при старте
- Если задача уже завершена: при подключении сразу отправляются буферизованные события, затем соединение закрывается
- Если задача не найдена: закрыть соединение с кодом 4004

---

### GET /health

Health check endpoint.

**Response 200:**
```json
{
  "status": "ok",
  "uptime": 12345,
  "timestamp": "ISO8601"
}
```

---

## Rate Limiting

- Алгоритм: sliding window counter
- Лимит: 10 задач / 60 секунд / пользователь (идентификатор = IP в MVP)
- In-memory Map (MVP; в production — Redis `@fastify/rate-limit`)
- При превышении: HTTP 429 + заголовок `Retry-After: <seconds>`

---

## CORS Configuration

```
Origin: http://localhost:3000 (dev), https://manusru.ru (prod)
Methods: GET, POST, OPTIONS
Headers: Content-Type, Authorization
Credentials: true
```

---

## Validation

Все входные данные валидируются Zod-схемами:
- `CreateTaskSchema` — text, files[], plan
- `SendMessageSchema` — text
- Параметры маршрута `:id` — UUID format

Схемы экспортируются из `@manusru/shared/schemas`.

---

## Logging

Pino structured logging на каждом значимом шаге:

| Event | Level | Fields |
|-------|-------|--------|
| Task created | info | taskId, plan, fileCount |
| Sandbox started | info | taskId, sandboxId |
| Event received | debug | taskId, eventType |
| Task completed | info | taskId, durationMs, artifactCount |
| Task failed | error | taskId, error |
| Rate limit hit | warn | ip, taskCount, windowMs |
| WebSocket connected | debug | taskId, remoteAddress |
| WebSocket disconnected | debug | taskId, code |

---

## Integration with @manusru/sandbox

```typescript
import {
  SandboxManager,
  SandboxError,
} from '@manusru/sandbox';

// Task creation flow:
// 1. Instantiate SandboxManager with config from env
// 2. Call manager.createAndExecute(task, plan) -> AsyncGenerator<SandboxEvent>
// 3. Fan-out events to WebSocket subscribers via WebSocketManager
// 4. On task_complete / error / interrupt: update task store
```

---

## Non-Functional Requirements

| Requirement | Target |
|-------------|--------|
| POST /api/tasks response time | < 200ms (before sandbox boot) |
| WebSocket event latency | < 100ms |
| Max concurrent WebSocket connections | 1000 (per instance) |
| Memory per in-memory task | < 1MB (event buffer capped at 500 events) |
| Graceful shutdown | Drain active tasks, destroy sandboxes |

---

## Dependencies

```
fastify: ^5.0.0
@fastify/cors: ^10.0.0
@fastify/websocket: ^11.0.0
zod: ^3.0.0
pino: ^9.0.0
uuid: ^10.0.0
@manusru/sandbox: workspace:*
@manusru/shared: workspace:*
```
