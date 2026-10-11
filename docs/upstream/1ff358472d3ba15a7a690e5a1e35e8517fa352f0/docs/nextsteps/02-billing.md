# 02 — Billing & ЮKassa

**Приоритет:** P0 — Critical
**Команда:** `/feature billing`
**Сложность:** High (3rd party integration + webhook + quota enforcement + UI)

## Проблема

Схема данных есть (`Subscription`, `User.plan`, `User.tasksUsedThisMonth`), `PLAN_LIMITS` определены, но:
- Нет API эндпоинтов для биллинга
- Нет интеграции с ЮKassa
- Квоты не проверяются при создании задач
- `tasksUsedThisMonth` никогда не инкрементируется
- Нет UI для управления подпиской

## Планы подписок

| План | Цена | Задач/мес | Timeout | Модель |
|------|------|-----------|---------|--------|
| Free | 0₽ | 3/день | 10 мин | Sonnet |
| Starter | 990₽/мес | 100/мес | 20 мин | Sonnet |
| Pro | 2,990₽/мес | 500/мес | 30 мин | Opus |
| Business | 9,990₽/мес | 2000/мес | 60 мин | Opus |

## Что нужно

### Phase 2A — Quota Enforcement (без платежей)

1. **Quota middleware** — `apps/api/src/middleware/quota-check.ts`
   - Проверка `user.plan` + `user.tasksUsedThisMonth` перед созданием задачи
   - Free plan: 3 задачи/день (отдельный счётчик `tasksUsedToday`)
   - Paid plans: проверка месячного лимита
   - Возврат 402 Payment Required с информацией о плане

2. **Инкремент счётчика** — в `execute-task.ts` после успешного создания task
   ```typescript
   await prisma.user.update({
     where: { id: userId },
     data: { tasksUsedThisMonth: { increment: 1 } },
   });
   ```

3. **Сброс месячного счётчика** — cron job или при проверке (lazy reset)
   - Вариант A: BullMQ repeatable job (если worker есть)
   - Вариант B: при каждом запросе проверять `currentPeriodEnd`, сбрасывать если прошёл

4. **GET /api/billing/usage** — возврат текущего использования
   ```json
   {
     "plan": "free",
     "tasksUsed": 2,
     "tasksLimit": 3,
     "periodType": "daily",
     "resetAt": "2026-02-20T00:00:00Z"
   }
   ```

### Phase 2B — ЮKassa Integration

5. **ЮKassa SDK** — `npm install @yookassa/sdk` в apps/api

6. **POST /api/billing/subscribe** — создание платежа
   - Принимает `{ plan: 'starter' | 'pro' | 'business' }`
   - Создаёт payment через ЮKassa API (auto-renewal)
   - Возвращает `{ paymentUrl }` для редиректа
   - Создаёт `Subscription` со статусом `trialing`

7. **POST /api/billing/webhook** — обработка ЮKassa callback
   - Верификация подписи (IP whitelist или HMAC)
   - `payment.succeeded` → активация подписки, обновление `user.plan`
   - `payment.canceled` → отмена подписки
   - `refund.succeeded` → откат плана к free
   - Idempotency: проверка `paymentId` перед обработкой

8. **POST /api/billing/cancel** — отмена подписки
   - Отменяет auto-renewal в ЮKassa
   - Подписка остаётся active до `currentPeriodEnd`
   - После `currentPeriodEnd` план → free

9. **Prisma migration** — добавить поля:
   ```prisma
   model User {
     tasksUsedToday   Int       @default(0)
     lastTaskDate     DateTime?  // для daily reset
   }
   ```

### Frontend

10. **Страница /pricing** — карточки планов с кнопками "Подключить"
11. **Страница /settings/billing** — текущий план, использование, кнопка отмены
12. **Quota bar** — в navbar показать использование: "2/3 задач сегодня"
13. **402 handling** — модалка "Лимит исчерпан" с кнопкой "Улучшить план"

## Файлы

```
apps/api/src/config.ts                     — YUKASSA_SHOP_ID, YUKASSA_SECRET
apps/api/src/lib/yukassa.ts                — NEW: ЮKassa client
apps/api/src/routes/billing.ts             — NEW: billing routes
apps/api/src/middleware/quota-check.ts      — NEW: quota enforcement
apps/api/src/routes/tasks.ts               — добавить quota check в POST /
apps/api/src/services/execute-task.ts       — increment tasksUsed
apps/api/src/index.ts                       — register billing routes
packages/db/prisma/schema.prisma            — migration для daily quota fields
apps/web/src/app/(dashboard)/pricing/       — NEW: pricing page
apps/web/src/app/(dashboard)/settings/      — NEW: billing settings
apps/web/src/components/quota-bar.tsx        — NEW: usage indicator
apps/web/src/stores/billing-store.ts         — NEW: Zustand billing store
```

## Зависимости

- NPM: `@yookassa/sdk` (или прямые HTTP вызовы к API v3)
- ENV: `YUKASSA_SHOP_ID`, `YUKASSA_SECRET_KEY`
- Тестовый магазин на yookassa.ru для sandbox-платежей

## Рекомендация

Реализовать в 2 этапа: сначала 2A (quota enforcement без платежей), затем 2B (ЮKassa). Это позволяет ограничивать free-пользователей до готовности платёжной системы.

## Тесты

- Unit: quota calculation, plan limits, webhook signature verification
- Integration: payment flow mock, subscription lifecycle
- E2E: register → exhaust free quota → see upgrade prompt
