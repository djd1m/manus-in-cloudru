# ADR-001: web-workspace bounded reuse

## Status
Accepted for implementation; acceptance tests pending.

## Context
Reuse the copied Manus repository and inspected local reference sources. See docs/architecture/ADR-001-cloudru-reuse.md.

## Drivers and options
Minimize new services and preserve tested ownership/event seams. Adapt existing modules rather than rebuild the platform.

## Decision
Adapt current routes and components, retain existing session/API integration, and use Copilot visual tokens with system fonts. Place personal settings at /settings; keep task routes. Verify an actual local browser journey using explicit demo sandbox execution.

## Consequences
Local demo validates UI/API/storage integration but does not establish FM/E2B connectivity. Existing route components may need focused changes; no entire design-system rewrite is required.

## Confirmation
1. `e2e/workspace.spec.ts` must exercise acceptance IDs from 01_requirements.md.

## Reconsideration trigger
Revisit when measured concurrency, recovery, key-rotation or artifact retention requirements exceed the current bounded design.
