# Архитектура Cloud.ru Manus

Переиспользуется существующий monorepo: Next.js (`apps/web`), Fastify (`apps/api`), Prisma/PostgreSQL (`packages/db`), E2B lifecycle и парсер Claude (`packages/sandbox`), общие типы (`packages/shared`). Граница авторизации находится в API; владение задачами и настройками определяется серверной сессией.

```mermaid
flowchart LR
  UI[Next.js web] --> API[Fastify API / session]
  API --> DB[PostgreSQL: users / encrypted FM settings / tasks / events]
  API --> E2B[Self-hosted E2B control API]
  E2B --> CLI[Ephemeral sandbox: run-agent]
  CLI --> FM[Cloud.ru Foundation Models]
  API --> Files[Durable bounded artifacts]
  API -->|WebSocket events| UI
```

Личный ключ хранится зашифрованным и передаётся только в окружение запуска своего пользователя; управляющий E2B-ключ остаётся в API. Публичный DTO настроек: `{configured, model, updatedAt}`; возвращаемого ключа или его суффикса нет. Текущий source baseline запускает CLI через E2B commands API; описание обязательного HTTP/SSE bridge в upstream устарело.

Решение и принятые ограничения: [ADR](architecture/ADR-001-cloudru-reuse.md). Выполнение остаётся в одном API-процессе; рестарт может оборвать задачу. Redis/BullMQ/MinIO не добавляются как обязательные компоненты этой итерации. Реальные endpoint/domain/template и защищённая сеть задаются оператором. Demo-адаптер отделён явной конфигурацией.


Контракт: [OpenSpec](../openspec/changes/cloudru-manus-web/proposal.md). Проверяемые сценарии: [acceptance-map](../openspec/changes/cloudru-manus-web/acceptance-map.md). Фактический статус: [delivery-status](delivery-status.md). Историческая версия: [upstream](upstream/README.md).
