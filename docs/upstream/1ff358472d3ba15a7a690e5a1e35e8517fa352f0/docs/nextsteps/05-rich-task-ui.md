# 05 — Rich Task UI

**Приоритет:** P1 — High
**Команда:** `/feature rich-task-ui`
**Сложность:** Medium (frontend-heavy, minimal backend changes)

## Проблема

Текущий UI задачи — линейный список событий. Документация описывает split-pane view с Agent Thoughts, Live Preview, Console, Files. Артефакты показаны как список path+size без preview/download.

## Что нужно

### 5A — Split-pane Execution View

1. **Resizable панели** — `npm install react-resizable-panels` в apps/web
2. **Layout** на странице задачи:
   ```
   ┌─────────────────────┬──────────────────────┐
   │  Agent Thoughts      │  Preview / Console   │
   │  (filtered events:   │  (tabs):             │
   │   agent_message,     │  - Console Output    │
   │   tool_call,         │  - Files             │
   │   tool_result)       │  - Preview           │
   │                      │                      │
   └─────────────────────┴──────────────────────┘
   ```
3. **Event filtering** — разделить events по панелям:
   - Left: `agent_message`, `tool_call`, `tool_result`, `subagent_spawn`
   - Right/Console: `console_output`
   - Right/Files: `file_created`, `artifacts_ready`

### 5B — Artifact Preview

4. **Inline preview** по типу файла:
   - `.md` → рендер Markdown (уже есть `MarkdownRenderer`)
   - `.html` → iframe sandbox
   - `.png`, `.jpg`, `.gif`, `.svg` → `<img>` tag
   - `.json` → syntax-highlighted JSON
   - `.txt`, `.csv` → monospace text
   - Остальное → "Скачать файл"

5. **Preview modal** — клик на артефакт → модалка с preview

6. **Зависит от**: [01-artifact-storage](./01-artifact-storage.md) для download URLs. Без MinIO preview невозможен (content не хранится). Preview можно реализовать в виде lazy-load: `GET /api/tasks/:id/artifacts/:filename`

### 5C — Улучшения UX

7. **Auto-scroll** — events list auto-scrolls to bottom during execution
8. **Collapse/expand** — tool_call events collapsible (показать summary, развернуть для деталей)
9. **Timestamps** — относительное время (2 сек назад, 1 мин назад)
10. **Progress indicator** — визуальный прогресс выполнения (spinner, шаги)
11. **Syntax highlighting** — для code blocks в agent_message events (`npm install shiki` или `prism-react-renderer`)

### 5D — Mobile Responsive

12. **Stacked layout** на мобильных — панели переключаются табами вместо split

## Файлы

```
apps/web/package.json                              — add react-resizable-panels, shiki
apps/web/src/app/(dashboard)/tasks/[id]/page.tsx   — split-pane layout
apps/web/src/components/task-split-view.tsx         — NEW: split pane container
apps/web/src/components/agent-thoughts-panel.tsx    — NEW: left panel
apps/web/src/components/task-console-panel.tsx      — NEW: console tab
apps/web/src/components/task-files-panel.tsx         — NEW: files tab
apps/web/src/components/artifact-preview.tsx         — NEW: preview by file type
apps/web/src/components/artifact-preview-modal.tsx   — NEW: fullscreen preview
apps/web/src/components/collapsible-event.tsx        — NEW: collapsible tool_call
```

## Тесты

- Visual: Storybook или manual testing для каждого типа preview
- Unit: event filtering logic
- E2E: run task → verify split pane renders → verify artifacts show preview
