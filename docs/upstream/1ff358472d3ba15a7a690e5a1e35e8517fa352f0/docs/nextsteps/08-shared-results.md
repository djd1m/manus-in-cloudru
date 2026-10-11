# 08 — Shared Results (Публичные ссылки)

**Приоритет:** P2 — Medium
**Команда:** `/plan shared-results`
**Сложность:** Low (DB model уже есть)

## Проблема

Модель `SharedResult` есть в Prisma schema (`publicToken`, `expiresAt`), но нет ни API, ни UI.

## Что нужно

### Backend

1. **POST /api/tasks/:id/share** — создать публичную ссылку
   - Auth required, ownership check
   - Генерация `publicToken` (nanoid, 21 символ)
   - TTL: 7 дней по умолчанию, configurable (1-30 дней)
   - Один task = одна активная ссылка (upsert)

2. **DELETE /api/tasks/:id/share** — отозвать ссылку

3. **GET /api/shared/:token** — публичный доступ (без auth)
   - Проверка `expiresAt`
   - Возвращает task detail + events + artifacts (read-only)
   - Не показывает userId, email

4. **GET /api/shared/:token/artifacts/:filename** — скачивание артефакта (без auth)
   - Зависит от [01-artifact-storage](./01-artifact-storage.md)

### Frontend

5. **Кнопка "Поделиться"** на странице задачи (для completed tasks)
6. **Модалка** с ссылкой, кнопкой копирования, настройкой TTL
7. **Публичная страница** `/shared/:token` — readonly view задачи (без navbar/auth)

## Файлы

```
apps/api/src/routes/shared.ts              — NEW: public share routes
apps/api/src/routes/tasks.ts               — add POST/DELETE /:id/share
apps/api/src/index.ts                      — register shared routes (no auth prefix)
apps/web/src/app/shared/[token]/page.tsx   — NEW: public result page
apps/web/src/components/share-dialog.tsx   — NEW: share modal
apps/web/src/app/(dashboard)/tasks/[id]/page.tsx — add share button
```

## Тесты

- Unit: token generation, expiry check
- Integration: share → access → verify content → expire → verify 404
