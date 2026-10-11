# Implementation Tasks: api-core

## Summary

Implement the Fastify 5 API server with task CRUD, WebSocket streaming,
rate limiting, health check, and integration with `@manusru/sandbox`.

---

## Task List

### T1 — Project scaffold (apps/api)

**Priority:** P0 — blocker for all other tasks

- [x] Create `apps/api/package.json` with dependencies
- [x] Create `apps/api/tsconfig.json` (extends root, strict mode, ESM)
- [x] Create `apps/api/vitest.config.ts`
- [x] Add `apps/api/src/index.ts` — entry point (server start + graceful shutdown)
- [x] Add `apps/api/src/config.ts` — load & validate env vars with Zod

---

### T2 — Shared Zod schemas

**Priority:** P0 — required by routes

- [x] Zod schemas created in `apps/api/src/schemas.ts` (CreateTaskBody, TaskListQuery, TaskDetail, SendMessage, Auth, Health, TaskParams)
- [x] Export and use in routes

Note: schemas live in `apps/api/src/schemas.ts` rather than `packages/shared/` — works fine for current architecture.

---

### T3 — Task store (DB-backed)

**Priority:** P0 — required by routes and WebSocket manager

- [x] `apps/api/src/services/task-repository.ts` — Prisma-backed TaskRepository
- [x] Event buffer capped at `MAX_EVENT_BUFFER = 500`
- [x] Full CRUD + status transitions + event management
- [x] Tests: `apps/api/src/__tests__/task-repository.test.ts` (20+ test cases)

Note: implemented as PostgreSQL/Prisma store instead of in-memory — better than spec.

---

### T4 — Rate limiter

**Priority:** P0 — required by task creation route

- [x] `apps/api/src/middleware/rate-limiter.ts` — sliding window, in-memory Map
- [x] `cleanup()` method on `setInterval` every 5 min
- [x] Tests: `apps/api/src/__tests__/rate-limiter.test.ts`

---

### T5 — WebSocket manager

**Priority:** P0 — required by task streaming route

- [x] `apps/api/src/services/ws-manager.ts` — subscribe, unsubscribe, broadcast, cleanup, closeAll
- [x] Stale connection pruning during broadcast
- [x] Tests: `apps/api/src/__tests__/ws-manager.test.ts`

---

### T6 — Task routes

**Priority:** P1 — core feature

- [x] `POST /api/tasks` — validate, rate-limit, create task, launch executeTask
- [x] `GET /api/tasks` — list user tasks
- [x] `GET /api/tasks/:id` — fetch task status + events
- [x] `DELETE /api/tasks/:id` — delete with auth + ownership + active task guard
- [x] `POST /api/tasks/:id/interrupt` — interrupt running task
- [x] `POST /api/tasks/:id/message` — stub (returns 501 NOT_IMPLEMENTED)
- [x] `WS /api/tasks/:id/stream` — WebSocket handler with replay + 4004 on not-found

Note: message forwarding (`POST /:id/message`) returns 501 — requires SandboxAgentClient integration.

---

### T7 — executeTask service

**Priority:** P1 — core execution logic

- [x] `apps/api/src/services/execute-task.ts` — iterates SandboxManager generator
- [x] Fan-out events to wsManager.broadcast
- [x] Handles SandboxError and unknown errors
- [x] Updates repository on completion/failure
- [x] Tests: `apps/api/src/__tests__/execute-task.test.ts`

---

### T8 — Health check route

**Priority:** P2

- [x] `GET /health` → `{ status: 'ok', uptime, version, timestamp }`
- [x] Implemented inline in `apps/api/src/index.ts`

---

### T9 — Server assembly & plugins

**Priority:** P1

- [x] CORS (`@fastify/cors`)
- [x] Cookies (`@fastify/cookie`)
- [x] WebSocket (`@fastify/websocket`)
- [x] Auth plugin
- [x] All routes with `/api` prefix
- [x] Graceful shutdown: `wsManager.closeAll`, `rateLimiter.destroy`, `disconnectPrisma`, `app.close`

---

### T10 — Integration tests

**Priority:** P2

- [x] `execute-task.test.ts` — service-level tests
- [x] `rate-limiter.test.ts`
- [x] `task-repository.test.ts`
- [x] `ws-manager.test.ts`
- [x] `auth.test.ts`
- [x] HTTP-level endpoint integration tests — `task-endpoints.test.ts` (40 cases) + reusable `test-helpers.ts`

---

### T11 — Logging audit

**Priority:** P2

- [x] Structured Pino logging across modules
- [x] taskId present on task-related log entries
- [x] Formal audit: 5 CRITICAL + 3 WARNING issues found and fixed (sessionId removed from responses, raw Error sanitized, auth/rate-limit/WS failures logged)

---

### T12 — Docker Compose wiring

**Priority:** P2

- [x] `api` service in `docker-compose.yml`
- [x] Build from `apps/api`, port `4000:4000`
- [x] Env vars: DATABASE_URL, E2B_API_KEY, ANTHROPIC_API_KEY
- [x] `depends_on: postgres`

---

### T13 — DELETE /api/tasks/:id endpoint + UI

**Priority:** P1 — feature enhancement

- [x] Add `delete(id)` method to `TaskRepository`
- [x] Add `DELETE /:id` route with auth, ownership check, active task guard
- [x] Add `api.tasks.delete()` to frontend api-client
- [x] Add `deleteTask()` action to task-store
- [x] Add AlertDialog confirmation UI to TaskCard
- [x] Only show delete button for non-active tasks (completed, failed, interrupted)

---

## Dependency Graph

```
T1 (scaffold)
  └─ T2 (schemas)
       └─ T3 (task store)
            ├─ T4 (rate limiter)
            ├─ T5 (ws manager)
            └─ T7 (execute task)
                 ├─ T6 (routes)
                 │    └─ T9 (server assembly)
                 └─ T8 (health)
                      └─ T9
                           └─ T10 (integration tests)
                                └─ T11 (logging audit)
                                     └─ T12 (docker)
```

---

## Definition of Done

- [ ] All tasks completed
- [ ] All tests pass (`vitest run`)
- [ ] TypeScript compiles without errors (`tsc --noEmit`)
- [ ] ESLint passes
- [ ] Manual smoke test: POST /api/tasks → WebSocket receives events
- [ ] Review gate: no CRITICAL issues from `@code-reviewer`
