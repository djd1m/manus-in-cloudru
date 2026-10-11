# Next Steps — Обзор и приоритеты

## Текущее состояние (февраль 2026)

Ядро MVP работает: регистрация/логин → создание задачи → выполнение Claude Code в E2B sandbox → стриминг событий через WebSocket → отображение на фронтенде.

## Приоритеты реализации

| # | План | Приоритет | Сложность | Команда |
|---|------|-----------|-----------|---------|
| 01 | [Artifact Storage (MinIO)](./01-artifact-storage.md) | **P0 — Critical** | Medium | `/feature artifact-storage` |
| 02 | [Billing & ЮKassa](./02-billing.md) | **P0 — Critical** | High | `/feature billing` |
| 03 | [File Upload](./03-file-upload.md) | **P1 — High** | Low | `/plan file-upload` |
| 04 | [Follow-up Messages](./04-follow-up-messages.md) | **P1 — High** | Medium | `/plan follow-up-messages` |
| 05 | [Rich Task UI](./05-rich-task-ui.md) | **P1 — High** | Medium | `/feature rich-task-ui` |
| 06 | [BullMQ Worker](./06-bullmq-worker.md) | **P2 — Medium** | High | `/feature bullmq-worker` |
| 07 | [Redis Integration](./07-redis-integration.md) | **P2 — Medium** | Low | `/plan redis-integration` |
| 08 | [Shared Results](./08-shared-results.md) | **P2 — Medium** | Low | `/plan shared-results` |
| 09 | [Admin Panel](./09-admin-panel.md) | **P3 — Low** | Medium | `/feature admin-panel` |
| 10 | [OAuth Providers](./10-oauth.md) | **P3 — Low** | Medium | `/plan oauth` |
| 11 | [Monitoring & CI/CD](./11-monitoring-cicd.md) | **P3 — Low** | Medium | `/plan monitoring` |

## Когда использовать `/plan` vs `/feature`

- **`/plan`** — для изолированных задач, которые затрагивают 1-3 файла и не требуют BDD-валидации. Генерирует spec + pseudocode + tasks.
- **`/feature`** — для полноценных фич, затрагивающих backend + frontend + тесты. Полный lifecycle: plan → validate (INVEST/SMART) → implement → review.

## Рекомендуемый порядок

```
Phase 1 (MVP launch):  01 → 02 → 03 → 04 → 05
Phase 2 (Scale):       06 → 07 → 08
Phase 3 (Growth):      09 → 10 → 11
```

Phase 1 делает продукт пригодным для коммерческого запуска.
Phase 2 готовит инфраструктуру к нагрузке.
Phase 3 — удобства и операционная зрелость.
