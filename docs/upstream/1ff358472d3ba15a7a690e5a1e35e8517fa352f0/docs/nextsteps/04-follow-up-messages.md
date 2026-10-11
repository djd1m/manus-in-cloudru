# 04 — Follow-up Messages (Пересылка сообщений агенту)

**Приоритет:** P1 — High
**Команда:** `/plan follow-up-messages`
**Сложность:** Medium (sandbox bridge + API wiring + UI)

## Проблема

`POST /api/tasks/:id/message` существует, но возвращает 501. Sandbox-server (`e2b-template/sandbox-server/server.mjs`) уже реализует `POST /sessions/:id/messages` с stdin pipe. Нужно связать API с sandbox-server.

## Что нужно

### Backend

1. **SandboxAgentClient** — HTTP клиент для sandbox-server
   - Сейчас `SandboxManager` запускает Claude CLI напрямую через `commands.run()`
   - Нужно: либо (A) использовать sandbox-server HTTP API, либо (B) pipe stdin напрямую
   - **Рекомендация: вариант B** — проще, sandbox-manager уже имеет handle на sandbox

2. **Хранение sandbox reference** — проблема: `executeTask()` запускает sandbox в `setImmediate()` и не сохраняет reference на running sandbox
   - Решение: Map `taskId → { sandbox, stdinWrite }` в памяти API процесса
   - `execute-task.ts` регистрирует sandbox при старте, удаляет при завершении

3. **Wire POST /:id/message** — вместо 501:
   ```typescript
   const runner = activeSandboxes.get(params.id);
   if (!runner) { return reply.status(409)... }
   await runner.sendMessage(body.message);
   return reply.send({ sent: true });
   ```

4. **stdin forwarding** — два варианта:
   - Через sandbox-server: `POST http://sandbox:3001/sessions/:sessionId/messages`
   - Через direct file write: `sandbox.files.write('/tmp/stdin-pipe', message)`
   - Sandbox-server вариант предпочтительнее — он уже реализует pipe

### Frontend

5. **Message input** на странице задачи — показывается только когда `status === 'executing'`:
   - Текстовое поле + кнопка "Отправить"
   - Отправляет `POST /api/tasks/:id/message`
   - Добавляет user_message event в локальный event list

6. **Event type** — добавить `user_message` в `SandboxEventType` enum

## Файлы

```
apps/api/src/services/execute-task.ts         — register/unregister active sandbox
apps/api/src/services/active-sandboxes.ts     — NEW: Map<taskId, SandboxRunner>
apps/api/src/routes/tasks.ts                  — wire POST /:id/message
packages/sandbox/src/sandbox-manager.ts       — expose sendMessage method
packages/shared/src/types/sandbox.ts          — add user_message event type
packages/db/prisma/schema.prisma              — add user_message to enum
apps/web/src/app/(dashboard)/tasks/[id]/page.tsx — message input
apps/web/src/components/message-input.tsx      — NEW: message input component
apps/web/src/stores/task-store.ts              — sendMessage action
```

## Зависимости

- Нет внешних зависимостей
- Зависит от: sandbox-server уже запущен в E2B template (реализовано)

## Тесты

- Unit: active-sandboxes register/unregister/get
- Integration: send message → verify stdin received in sandbox
- Manual: запустить задачу → отправить follow-up → увидеть реакцию агента
