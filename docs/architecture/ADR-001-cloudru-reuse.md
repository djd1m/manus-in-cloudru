# ADR-001: Reuse the existing web platform and self-hosted E2B seam

## Status
Accepted for local implementation; live Cloud.ru acceptance pending.

## Context
The copied Manus repository already implements auth, task ownership, PostgreSQL events, WebSocket streaming and direct Claude CLI execution through E2B commands. The archived upstream CLAUDE.md describes an older HTTP/SSE bridge and billing roadmap; those descriptions do not establish runtime capability. The public E2B feasibility project documents research templates with run-agent and historical conditional PoC results.

## Drivers and options
Keep a reviewable web product with personal FM keys and few moving parts. Alternatives: rewrite the agent/platform; add multi-agent runtime and queues; adapt existing factory/parser. Select adaptation: the existing seams already separate web, API, persistence and sandbox lifecycle.

## Decision
Retain Next/Fastify/Prisma/session/task/event boundaries. Use encrypted per-user FM settings, pass only task owner credentials into an ephemeral E2B sandbox, configure a protected self-hosted E2B endpoint explicitly, and run the research-compatible Claude wrapper. Cloud credentials remain outside sandbox. Durable bounded artifact storage belongs to the API with owner checks. Remove commercial payment/tier behavior. Explicit demo execution supports local preview without claiming live connectivity.

## Consequences
Single API process still owns execution and live connections: restarts interrupt work, horizontal scaling requires later queue/coordination work. Artifact storage needs retention/backups before production operation. Server key loss makes stored FM keys unreadable; server compromise can decrypt them. Credentials inside microVMs are accessible to that task's agent, so this is not a secret-hiding guarantee against its own executable code. Research templates/aliases and network policy do not prove a deployed endpoint or full isolation. No new Redis/BullMQ/MinIO dependency is required for this preview.

## Confirmation
1. apps/api/src/__tests__/fm-settings.test.ts proves owner isolation and secret-safe responses.
2. packages/sandbox/src/__tests__/sandbox-manager.test.ts proves credential flow, failure and cleanup.
3. apps/api/src/__tests__/execute-task.test.ts proves artifacts before completion.
4. e2e/workspace.spec.ts verifies the user journey against local API and database, with sandbox execution mode recorded.
Live acceptance must independently create/execute/download/kill on the operator's actual Cloud.ru environment before any live claim.

## Reconsideration trigger
Introduce durable workers when restart recovery or concurrent multi-instance execution becomes required; external artifact storage when measured limits exceed bounded local storage; key management service when shared production operations require key rotation/recovery controls.
