# ADR-001: cloudru-e2b bounded reuse

## Status
Accepted for implementation; acceptance tests pending.

## Context
Reuse the copied Manus repository and inspected local reference sources. See docs/architecture/ADR-001-cloudru-reuse.md.

## Drivers and options
Minimize new services and preserve tested ownership/event seams. Adapt existing modules rather than rebuild the platform.

## Decision
Reuse the E2B factory and Claude parser; parameterize self-hosted endpoint and template, use research run-agent with per-task FM env. Collect bounded durable artifacts before final state and cleanup. Provide explicitly selected demo adapter for local product acceptance.

## Consequences
Template compatibility is an operator contract; imported research aliases are not deployed resources. Single-process execution lacks restart recovery. Bounded artifact storage has finite capacity and requires operational retention.

## Confirmation
1. `packages/sandbox/src/__tests__/sandbox-manager.test.ts` must exercise acceptance IDs from 01_requirements.md.
2. `apps/api/src/__tests__/execute-task.test.ts` must exercise acceptance IDs from 01_requirements.md.
3. `apps/api/src/__tests__/task-endpoints.test.ts` must exercise acceptance IDs from 01_requirements.md.

## Reconsideration trigger
Revisit when measured concurrency, recovery, key-rotation or artifact retention requirements exceed the current bounded design.
