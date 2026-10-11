# 06 — BullMQ Worker

**Приоритет:** P2 — Medium
**Команда:** `/feature bullmq-worker`
**Сложность:** High (new app + queue architecture + refactor execute-task)

## Проблема

Сейчас sandbox execution запускается через `setImmediate()` в API процессе. Это:
- Блокирует API при высокой нагрузке
- Не выживает restart API (задача теряется)
- Нет retry при сбоях
- Нет concurrency control
- Нет dead letter queue

## Что нужно

### 6A — Создание apps/worker

1. **Scaffold** `apps/worker/`:
   ```
   apps/worker/
   ├── package.json
   ├── tsconfig.json
   ├── src/
   │   ├── index.ts           — worker entry point
   │   ├── config.ts          — env config (REDIS_URL, etc.)
   │   ├── processors/
   │   │   ├── execute-task.ts — main task processor
   │   │   └── cleanup.ts     — sandbox cleanup processor
   │   └── queues.ts          — queue definitions
   └── Dockerfile
   ```

2. **Dependencies**: `bullmq`, `ioredis`, `@manusru/sandbox`, `@manusru/db`, `@manusru/shared`

### 6B — Queue Architecture

3. **Queues**:
   - `task-execution` — основная очередь выполнения задач
   - `sandbox-cleanup` — cleanup abandoned sandboxes (repeatable, every 5 min)
   - `quota-reset` — monthly quota reset (repeatable, 1st of month)

4. **Task execution processor**:
   ```typescript
   worker.process('task-execution', async (job) => {
     const { taskId, text, template, userId } = job.data;
     // Move sandbox execution logic from execute-task.ts
     // Stream events via Redis pub/sub instead of in-memory wsManager
   });
   ```

5. **Concurrency**: `concurrency: 5` (configurable per plan)

6. **Retry**: 1 retry with 30s delay for SANDBOX_CREATE_FAILED

7. **Dead letter**: failed tasks after retry → update status to 'failed'

### 6C — Refactor API

8. **API → Queue** — в `POST /api/tasks`:
   ```typescript
   // Before: setImmediate(() => executeTask(...))
   // After:
   await taskExecutionQueue.add('execute', {
     taskId: task.id,
     text: body.text,
     template: body.template,
     userId: req.user.id,
   });
   ```

9. **Event bridge** — worker → API → WebSocket:
   - Worker publishes events to Redis pub/sub channel `task-events:{taskId}`
   - API subscribes and forwards to WebSocket clients
   - Или: worker writes events to DB, API polls / uses pg NOTIFY

10. **Health check** — `GET /api/worker/health` для мониторинга worker status

### 6D — Docker

11. **Dockerfile** для worker
12. **docker-compose.yml** — обновить worker service (сейчас ссылается на несуществующую директорию)

## Файлы

```
apps/worker/                              — NEW: entire directory
apps/api/src/routes/tasks.ts              — replace setImmediate with queue.add
apps/api/src/services/execute-task.ts     — move to worker, keep as shared logic
apps/api/src/lib/redis.ts                 — NEW: Redis/ioredis client
apps/api/src/services/ws-manager.ts       — subscribe to Redis pub/sub
packages/shared/src/types/queue.ts        — NEW: job payload types
docker-compose.yml                        — fix worker service
```

## Зависимости

- NPM: `bullmq`, `ioredis` в apps/worker и apps/api
- Redis: уже в docker-compose, нужно запустить
- Зависит от: [07-redis-integration](./07-redis-integration.md) — Redis client нужен в API

## Рекомендация

Реализовывать ПОСЛЕ Redis integration (07). BullMQ требует Redis. Можно реализовать 07 → 06 в одном спринте.

## Тесты

- Unit: queue job serialization, processor logic (mock sandbox)
- Integration: enqueue → process → verify task status updated
- Load: 10 concurrent tasks → verify all complete
