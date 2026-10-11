# 03 — File Upload в задачах

**Приоритет:** P1 — High
**Команда:** `/plan file-upload`
**Сложность:** Low (инфраструктура уже готова на 70%)

## Проблема

Типы `TaskFile` и `TaskInput.files` определены в `packages/shared`. `SandboxManager.createAndExecute()` принимает `files` и инжектирует их в `/workspace/`. Но:
- API не принимает multipart/form-data
- `executeTask()` передаёт `files: []` hardcoded
- Фронтенд не имеет file picker

## Что нужно

### Backend

1. **Multipart plugin** — `npm install @fastify/multipart` в apps/api

2. **Обновить POST /api/tasks** — принимать multipart вместо JSON:
   ```
   text: string (field)
   template: string (field, optional)
   files[]: File (up to 10 files, max 50MB each)
   ```

3. **Валидация файлов** — согласно security rules:
   - Whitelist: `.csv, .xlsx, .pdf, .txt, .json, .zip, .png, .jpg`
   - Max size: 50MB per file
   - Sanitize filename (no `../`, no `/`)
   - Max 10 files per task

4. **Передать файлы в executeTask** — конвертировать multipart buffers в `TaskFile[]`

5. **Сохранить metadata** — обновить `inputFiles` JSON в Task record

### Frontend

6. **File picker** в `task-create-dialog.tsx`:
   - Drag & drop zone
   - Список выбранных файлов с размером и кнопкой удаления
   - Валидация расширений и размера на клиенте
   - Отправка как FormData вместо JSON

7. **Обновить task-store.ts** — `createTask()` использует FormData

## Файлы

```
apps/api/package.json                        — add @fastify/multipart
apps/api/src/index.ts                        — register multipart plugin
apps/api/src/routes/tasks.ts                 — переписать POST / на multipart
apps/api/src/services/execute-task.ts         — принимать files parameter
apps/web/src/components/task-create-dialog.tsx — file picker UI
apps/web/src/stores/task-store.ts             — FormData в createTask
apps/web/src/lib/api.ts                       — upload helper
```

## Тесты

- Unit: filename sanitization, extension whitelist
- Integration: upload multipart → verify files in task record
- Manual: drag & drop файл → видим его в sandbox /workspace/
