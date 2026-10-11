# 09 — Admin Panel

**Приоритет:** P3 — Low
**Команда:** `/feature admin-panel`
**Сложность:** Medium (new role system + CRUD UI)

## Проблема

Нет admin-функционала. Управление пользователями/задачами возможно только через Prisma Studio.

## Что нужно

### Backend

1. **Role field** — добавить в User model:
   ```prisma
   role  UserRole  @default(user)

   enum UserRole {
     user
     admin
   }
   ```

2. **Admin middleware** — `apps/api/src/middleware/require-admin.ts`
   - Проверяет `req.user.role === 'admin'`

3. **Admin routes** — `apps/api/src/routes/admin.ts`, prefix `/api/admin`:
   - `GET /users` — список пользователей с пагинацией, фильтрами
   - `GET /users/:id` — детали пользователя + его задачи
   - `PATCH /users/:id` — изменить plan, role, ban
   - `GET /tasks` — все задачи (все пользователи)
   - `GET /tasks/:id` — любая задача без ownership check
   - `POST /tasks/:id/interrupt` — прервать любую задачу
   - `GET /stats` — dashboard stats (users count, tasks today, active sandboxes)

### Frontend

4. **Admin layout** — `/admin/` с sidebar navigation
5. **Users page** — таблица пользователей, поиск, фильтры
6. **Tasks page** — таблица всех задач, фильтры по status/user
7. **Dashboard** — metrics карточки (total users, tasks today, revenue)
8. **Route guard** — redirect non-admins

### Seed

9. **Seed script** — `packages/db/prisma/seed.ts` — создать admin user

## Файлы

```
packages/db/prisma/schema.prisma           — add UserRole enum, role field
packages/db/prisma/seed.ts                 — NEW: admin seed
apps/api/src/middleware/require-admin.ts    — NEW
apps/api/src/routes/admin.ts               — NEW
apps/api/src/index.ts                      — register admin routes
apps/web/src/app/admin/                    — NEW: admin pages
apps/web/src/components/admin/             — NEW: admin components
```

## Тесты

- Unit: admin middleware rejects non-admin
- Integration: admin CRUD operations
- Security: verify non-admin cannot access admin routes
