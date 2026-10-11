# Auth — Lucia Auth 3 Email+Password

## Overview
Cookie-based authentication with email+password using Lucia Auth 3, Argon2id password hashing, and PostgreSQL-backed sessions.

## Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/auth/register | No | Create account |
| POST | /api/auth/login | No | Sign in (rate-limited) |
| POST | /api/auth/logout | Yes | Sign out |
| GET | /api/auth/me | Yes | Current user info |

## Security
- Argon2id with OWASP-recommended params (memoryCost: 19456, timeCost: 2)
- Constant-time login failure (hash even when user not found)
- Login rate limiting: 5 attempts / 5 minutes per IP
- Session cookie: HttpOnly, SameSite=Lax, Secure in production
- Task ownership enforced on all task routes (403 for wrong user)

## Out of Scope
- OAuth (Yandex/VK)
- Password reset
- Email verification
