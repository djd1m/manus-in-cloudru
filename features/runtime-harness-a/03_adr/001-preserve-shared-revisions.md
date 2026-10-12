# ADR-001: Persist shared revisions and task snapshots

## Status
proposed — implementation choice under owner-approved scope; revisit at failed confirmation or measured scaling constraint.

## Context
A/B/C need the same source of truth while active tasks must not drift. Supports FR-1, FR-2, FR-3, FR-10.

## Decision Drivers
High: ownership, truthful readiness and task reproducibility. Medium: implementation simplicity and preserved Manus stack.

## Considered Options
| Option | Benefit | Cost |
| --- | --- | --- |
| Normalized library + immutable bounded revision payload + task snapshot | shared ownership and atomic launch | migration and retained data |
| Per-layout localStorage | easy prototype iteration | divergent defaults and mutable running tasks |

## Decision
Persist Prisma harness identity/revisions/preferences and schema-versioned Task snapshot. A uses domain API; future B/C only project the same choices.

## Rationale
Choose the first option because ownership and reproducibility outweigh smaller initial implementation. The second remains useful for disposable prototypes but fails the production driver.

## Consequences
Positive: explicit testable boundary. Accepted downside: migration and retained data; mitigate through sequential coherent slices and one shared lifecycle. No new service required. Follow-up ADR only if private registries, caches or multiple active sets become necessary. After-action review: root/reviewer at first real owner walkthrough and after one month of use.

## Confirmation
Method: automated boundary test plus local live/UI receipt. Monitoring: relevant test suite and per-slice acceptance map. Success metric: all refusal cases pass; no silent fallback. Owner: coder tests, Astra independent review, root live verification. Load-bearing property: foreign revision rejected and edit cannot mutate submitted snapshot. Required automated check: `apps/api/src/__tests__/harness-selection.test.ts`. Dependency outage produces explicit error, bounded cleanup and no readiness success; concurrent state changes use optimistic version/fingerprint checks.
