# 07 — Redis Integration

**Приоритет:** P2 — Medium
**Команда:** `/plan redis-integration`
**Сложность:** Low (infrastructure wiring)

## Проблема

Redis 7 запущен в Docker, но код его не использует. Rate limiting — in-memory Map (теряется при restart). Сессии — Prisma/PostgreSQL (медленнее). Нет pub/sub для event bridge.

## Что нужно

1. **Redis client** — `apps/api/src/lib/redis.ts`
   ```typescript
   import Redis from 'ioredis';
   export const redis = new Redis(config.REDIS_URL);
   ```

2. **Config** — добавить `REDIS_URL` в `apps/api/src/config.ts`:
   ```typescript
   REDIS_URL: z.string().default('redis://localhost:6379'),
   ```

3. **Rate limiter → Redis** — переписать `middleware/rate-limiter.ts`:
   - Sliding window на Redis (ZADD + ZRANGEBYSCORE)
   - Или simple INCR + EXPIRE
   - Преимущество: rate limit выживает restart, работает с несколькими API instances

4. **Session adapter** — опционально (Lucia Auth поддерживает Redis adapter):
   - `@lucia-auth/adapter-redis` или custom
   - Быстрее чем PostgreSQL для session lookup
   - Не критично для MVP — можно отложить

5. **Event pub/sub** — для BullMQ worker (см. план 06):
   - Channel: `task-events:{taskId}`
   - Worker publishes, API subscribes → forwards to WebSocket
   - Реализовать вместе с BullMQ worker

## Файлы

```
apps/api/package.json                    — add ioredis
apps/api/src/config.ts                   — add REDIS_URL
apps/api/src/lib/redis.ts               — NEW: Redis client singleton
apps/api/src/middleware/rate-limiter.ts   — rewrite to Redis-backed
apps/api/src/index.ts                    — graceful disconnect
```

## Зависимости

- NPM: `ioredis` в apps/api
- Docker: Redis уже работает на :6379

## Тесты

- Unit: Redis rate limiter (mock ioredis)
- Integration: increment → verify limit → wait → verify reset
