# ADR-003: Adapt native runtimes explicitly

## Status
proposed — implementation choice under owner-approved scope; revisit at failed confirmation or measured scaling constraint.

## Context
Native skills/plugins/hooks are not interchangeable and current executor parses Claude only. Supports FR-4, FR-5, FR-9, FR-11.

## Decision Drivers
High: ownership, truthful readiness and task reproducibility. Medium: implementation simplicity and preserved Manus stack.

## Considered Options
| Option | Benefit | Cost |
| --- | --- | --- |
| Native-preserving source plus explicit runtime adapters | preserves lifecycle/profile semantics | adapter-specific tests and release gates |
| Convert every source to common SKILL.md | simple universal UI | silent loss of native behavior |

## Decision
Keep original bundle; adapter declares capabilities/profile/version and translates events into existing shared stream. Unsupported combinations fail before sandbox create. Enable each runtime only after local live receipt. External MCP is separate gated capability.

## Rationale
Choose the first option because ownership and reproducibility outweigh smaller initial implementation. The second remains useful for disposable prototypes but fails the production driver.

## Consequences
Positive: explicit testable boundary. Accepted downside: adapter-specific tests and release gates; mitigate through sequential coherent slices and one shared lifecycle. No new service required. Follow-up ADR only if private registries, caches or multiple active sets become necessary. After-action review: root/reviewer at first real owner walkthrough and after one month of use.

## Confirmation
Method: automated boundary test plus local live/UI receipt. Monitoring: relevant test suite and per-slice acceptance map. Success metric: all refusal cases pass; no silent fallback. Owner: coder tests, Astra independent review, root live verification. Load-bearing property: unavailable runtime never falls back; selected native profile loaded. Required automated check: `packages/sandbox/src/__tests__/runtime-adapters.test.ts`. Dependency outage produces explicit error, bounded cleanup and no readiness success; concurrent state changes use optimistic version/fingerprint checks.
