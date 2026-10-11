# Security Rules

## Sandbox Security
- E2B Firecracker = hardware-level isolation (KVM). Trust the isolation.
- `--dangerously-skip-permissions` is safe INSIDE Firecracker sandbox
- ALWAYS destroy sandbox after task (no sandbox leaks)
- Set timeout per plan (10-60 min)
- User files go to /workspace/, results to /artifacts/

## API Security
- Zod validation on ALL endpoints
- Rate limiting: 10 tasks/min/user, 5 login/5min/IP
- Auth required on all non-public endpoints (Lucia Auth sessions)
- CORS: restrict to app domain
- HTTPS everywhere (TLS 1.3)

## Data Security
- User data: PostgreSQL on RU VPS (encrypted at rest)
- Artifacts: MinIO on RU VPS
- Sessions: Redis (ephemeral, server-side only)
- LLM calls: stateless, no Anthropic data retention

## Secrets Management
- Server secrets: environment variables (.env), never in code
- E2B_API_KEY, ANTHROPIC_API_KEY, YUKASSA_SECRET: .env only
- NEVER log API keys, tokens, or passwords
- NEVER commit .env files

## Input Validation
- Task text: max 10,000 chars, sanitize HTML
- File uploads: whitelist extensions (.csv, .xlsx, .pdf, .txt, .json, .zip, .png, .jpg)
- Filename: sanitize path traversal (no ../, no /)
- File size: max 50MB
- Agent output: sanitize before rendering in frontend (XSS prevention)
