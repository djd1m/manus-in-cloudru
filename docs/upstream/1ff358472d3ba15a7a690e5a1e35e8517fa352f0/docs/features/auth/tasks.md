# Auth Implementation Tasks

- [x] T1: Install dependencies (lucia, @lucia-auth/adapter-prisma, @node-rs/argon2, @fastify/cookie, fastify-plugin)
- [x] T2: Add Session model to Prisma schema, create migration
- [x] T3: Add SESSION_SECRET, LOGIN_RATE_LIMIT config vars
- [x] T4: Add RegisterBody, LoginBody, AuthUserResponse Zod schemas
- [x] T5: Create Lucia initializer (lib/auth.ts)
- [x] T6: Create Fastify type augmentation (types/fastify.d.ts)
- [x] T7: Create auth plugin with authenticate decorator (plugins/auth.ts)
- [x] T8: Create auth routes — register, login, logout, me (routes/auth.ts)
- [x] T9: Add userId to TaskRecord, update taskToRecord helper
- [x] T10: Add auth preHandler + ownership checks to all task routes
- [x] T11: Add auth check + ownership check to WS stream route
- [x] T12: Wire cookie plugin, lucia, auth plugin, auth routes in index.ts
- [x] T13: Write auth tests (14 test cases)
- [x] T14: Feature documentation
