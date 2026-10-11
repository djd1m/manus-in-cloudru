# ADR-001: byok-fm bounded reuse

## Status
Accepted for implementation; acceptance tests pending.

## Context
Reuse the copied Manus repository and inspected local reference sources. See docs/architecture/ADR-001-cloudru-reuse.md.

## Drivers and options
Minimize new services and preserve tested ownership/event seams. Adapt existing modules rather than rebuild the platform.

## Decision
Store a single encrypted settings record per user in existing PostgreSQL; authenticate through existing sessions. Use AES-256-GCM with user AAD, fixed FM endpoint and server-held encryption key. Keep plaintext scoped to execution; return only {configured, model, updatedAt}.

## Consequences
Server key lifecycle is operational work; server compromise can decrypt stored keys. Model IDs can be invalid at provider time and must produce a truthful failure.

## Confirmation
1. `apps/api/src/__tests__/fm-settings.test.ts` must exercise acceptance IDs from 01_requirements.md.
2. `apps/api/src/__tests__/credential-crypto.test.ts` must exercise acceptance IDs from 01_requirements.md.

## Reconsideration trigger
Revisit when measured concurrency, recovery, key-rotation or artifact retention requirements exceed the current bounded design.
