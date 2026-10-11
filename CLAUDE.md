# Cloud.ru Manus — project guidance

Use AGENTS.md for owner instructions, memory workflow and delivery policy. Current contract: openspec/changes/cloudru-manus-web. Source provenance and archived upstream guidance: docs/upstream/README.md.

Preserve the existing Next.js/Fastify/Prisma/PostgreSQL/auth/task/event seams. Claude CLI runs through E2B commands; self-hosted research-compatible run-agent is the intended integration. An HTTP/SSE bridge is not a required platform boundary. Do not build a new agent engine.

Personal Cloud.ru FM settings belong to the authenticated user. Store the key encrypted; public settings DTO is `{configured, model, updatedAt}`. Never return, persist into events or log plaintext credentials. E2B control credentials stay outside the sandbox. Live E2B destination/template must be explicitly configured; demo execution must be explicitly selected and clearly labeled.

Payments, subscriptions, YooKassa and commercial tier gating are excluded. Keep operational timeout/concurrency limits. Redis/BullMQ/MinIO are not mandatory dependencies for this bounded iteration.

User-facing text is Russian. Apply inspected Copilot design tokens documented in docs/design/source-profile.md. Do not copy proprietary font assets. Plan/review model: GPT-6 Astra; implementation model: GPT-6 Sol per owner instruction. Remote Autopilot admission failed on unsupported GitHub repository URL; no remote execution is claimed.

After every implemented and tested feature, reconcile source, OpenSpec scenarios and docs; run docs:check when available and record measured evidence. Distinguish planning, implementation, local verification and live Cloud.ru acceptance. See docs/delivery-status.md. Never promote historical PoC or demo tests to production/live claims.
