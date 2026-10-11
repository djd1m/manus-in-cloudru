# 01 — Artifact Storage (MinIO)

**Приоритет:** P0 — Critical
**Команда:** `/feature artifact-storage`
**Сложность:** Medium (backend + sandbox package + frontend)

## Проблема

Сейчас `artifact-collector.ts` собирает файлы из `/artifacts/` в sandbox, возвращает `{ path, size, content: Buffer }`, но API **отбрасывает `content`** — в БД сохраняются только path и size. Пользователь видит список файлов, но не может их скачать или просмотреть.

## Что нужно

### Backend

1. **MinIO client** — `packages/shared/src/minio-client.ts` или `apps/api/src/lib/minio.ts`
   - Подключение через env vars: `MINIO_ENDPOINT`, `MINIO_PORT`, `MINIO_ACCESS_KEY`, `MINIO_SECRET_KEY`
   - Bucket: `manusru-artifacts`
   - Автосоздание bucket при старте

2. **Загрузка артефактов** — в `apps/api/src/services/execute-task.ts`
   - После `sandboxManager.createAndExecute()` получаем артефакты с content
   - Upload каждого артефакта в MinIO: `artifacts/{taskId}/{filename}`
   - Сохранить в БД `artifacts` JSON: `[{ path, size, storageKey }]`

3. **API эндпоинты**:
   - `GET /api/tasks/:id/artifacts/:filename` — скачивание файла (проксирование из MinIO)
   - `GET /api/tasks/:id/artifacts` — скачивание всех артефактов как ZIP
   - Оба endpoint требуют аутентификацию + проверку ownership

4. **Config** — добавить MinIO переменные в `apps/api/src/config.ts`:
   ```typescript
   MINIO_ENDPOINT: z.string().default('localhost'),
   MINIO_PORT: z.string().default('9000').transform(Number),
   MINIO_ACCESS_KEY: z.string().default('minioadmin'),
   MINIO_SECRET_KEY: z.string().default('minioadmin'),
   MINIO_BUCKET: z.string().default('manusru-artifacts'),
   ```

### Frontend

5. **Кнопка скачивания** — на странице задачи `apps/web/src/app/(dashboard)/tasks/[id]/page.tsx`:
   - Кнопка "Скачать" рядом с каждым артефактом
   - Кнопка "Скачать всё (ZIP)" над списком
   - Inline preview для .md, .html, .txt, .json, изображений

### Infrastructure

6. **Docker** — MinIO уже есть в docker-compose.yml, нужно убедиться что он запущен
7. **Prisma** — миграция не нужна (artifacts — JSON поле), но обновить тип в shared types

## Файлы для изменения

```
apps/api/src/config.ts                    — добавить MINIO_* env vars
apps/api/src/lib/minio.ts                 — NEW: MinIO client singleton
apps/api/src/index.ts                     — передать minioClient в routes
apps/api/src/routes/tasks.ts              — добавить GET /:id/artifacts/*
apps/api/src/services/execute-task.ts     — upload артефактов после сбора
packages/sandbox/src/sandbox-manager.ts   — убедиться что content передаётся
packages/shared/src/types/sandbox.ts      — добавить storageKey в Artifact
apps/web/src/app/(dashboard)/tasks/[id]/page.tsx — кнопки скачивания + preview
apps/web/src/types/api.ts                 — обновить Artifact type
```

## Зависимости

- Docker: `docker start 2026-jan-pu-manusim-clone-01-minio-1` (или добавить в compose если нет)
- NPM: `npm install minio` в apps/api
- NPM: `npm install archiver @types/archiver` для ZIP

## Тесты

- Unit: minio client upload/download mock
- Integration: upload → download round-trip
- E2E: создать задачу → проверить артефакты доступны для скачивания
