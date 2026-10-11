# db-core — PostgreSQL + Prisma Persistence Layer

## Overview
Replace the in-memory `TaskService` with a PostgreSQL-backed persistence layer using Prisma 6 ORM. Data survives API server restarts.

## Entities
- **User** — email, name, plan tier, monthly task usage
- **Task** — user's task with input, status lifecycle, artifacts, errors
- **TaskEvent** — ordered sandbox events for a task (capped at 500)
- **Subscription** — user billing subscription (ЮKassa integration)
- **SharedResult** — public sharing tokens for task results

## Key Decisions
- PrismaClient singleton via `@manusru/db` package
- TaskRepository wraps Prisma calls, matching the old TaskService interface (but async)
- Anonymous `userId` placeholder until Lucia Auth integration
- Migration SQL generated offline (no live DB required during CI)
- TaskService kept as deprecated fallback for unit tests without DB

## Dependencies
- `@prisma/client` ^6.0.0
- `prisma` ^6.0.0 (devDependency)
- PostgreSQL 16 (via docker-compose)
