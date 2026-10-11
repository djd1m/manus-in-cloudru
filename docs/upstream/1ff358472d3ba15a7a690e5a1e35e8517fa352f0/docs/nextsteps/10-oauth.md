# 10 — OAuth Providers

**Приоритет:** P3 — Low (Phase 2)
**Команда:** `/plan oauth`
**Сложность:** Medium (4 провайдера, каждый со своим API)

## Проблема

Только email+password. Для RU рынка критичны Яндекс и VK OAuth.

## Что нужно

### Провайдеры (по приоритету)

1. **Яндекс OAuth** — основной для RU аудитории
2. **VK ID** — второй по популярности в RU
3. **Google** — для тех кто использует Gmail
4. **GitHub** — для разработчиков

### Backend

1. **OAuth routes** — `apps/api/src/routes/oauth.ts`:
   - `GET /api/auth/oauth/:provider` — redirect to provider
   - `GET /api/auth/oauth/:provider/callback` — handle callback

2. **OAuth config** — env vars per provider:
   ```
   YANDEX_CLIENT_ID, YANDEX_CLIENT_SECRET
   VK_CLIENT_ID, VK_CLIENT_SECRET
   GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET
   GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET
   ```

3. **Account linking** — `OAuthAccount` model:
   ```prisma
   model OAuthAccount {
     id         String @id @default(uuid())
     userId     String @db.Uuid
     provider   String // yandex, vk, google, github
     providerId String // user ID from provider
     user       User   @relation(...)
     @@unique([provider, providerId])
   }
   ```

4. **Logic**:
   - Callback → check OAuthAccount exists → login existing user
   - Callback → no OAuthAccount → check email exists → link account
   - Callback → no OAuthAccount → no email match → create new user
   - User can have multiple OAuth accounts + password

### Frontend

5. **OAuth buttons** на login/register pages:
   ```
   [🟡 Войти через Яндекс]
   [🔵 Войти через VK]
   [🔴 Войти через Google]
   [⚫ Войти через GitHub]
   ```

6. **Settings page** — управление connected accounts

### Библиотеки

- `arctic` (от автора Lucia Auth) — OAuth 2.0 client для всех провайдеров
- Или `oslo/oauth2` (companion library)

## Файлы

```
apps/api/src/config.ts                     — OAuth env vars
apps/api/src/routes/oauth.ts               — NEW: OAuth routes
apps/api/src/lib/oauth-providers.ts        — NEW: provider configs
packages/db/prisma/schema.prisma           — OAuthAccount model
apps/web/src/app/(auth)/login/page.tsx     — OAuth buttons
apps/web/src/app/(auth)/register/page.tsx  — OAuth buttons
```

## Тесты

- Unit: callback logic (mock provider responses)
- Integration: full OAuth flow with test credentials
- Security: CSRF protection (state parameter), redirect URI validation
