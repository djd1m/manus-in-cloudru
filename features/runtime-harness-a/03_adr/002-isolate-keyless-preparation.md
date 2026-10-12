# ADR-002: Isolate preparation from credentialed execution

## Status
proposed — implementation choice under owner-approved scope; revisit at failed confirmation or measured scaling constraint.

## Context
User-authored shell runs arbitrary code and current launcher injects FM at create. Supports FR-6, FR-7, FR-8, NFR-1.

## Decision Drivers
High: ownership, truthful readiness and task reproducibility. Medium: implementation simplicity and preserved Manus stack.

## Considered Options
| Option | Benefit | Cost |
| --- | --- | --- |
| Fresh keyless guest + isolated preparation phase | no platform/FM keys available during preparation | launcher phase changes |
| Current credentialed guest setup | lower implementation cost | arbitrary setup can read FM key |

## Decision
Create keyless sandbox; persist validation identity and cleanup separately; execute recipe through shared preparation module, then hand credentials to agent after preparation under approved trusted-source model. Validation never launches credentialed agent.

## Rationale
Choose the first option because ownership and reproducibility outweigh smaller initial implementation. The second remains useful for disposable prototypes but fails the production driver.

## Consequences
Positive: explicit testable boundary. Accepted downside: launcher phase changes; mitigate through sequential coherent slices and one shared lifecycle. No new service required. Follow-up ADR only if private registries, caches or multiple active sets become necessary. After-action review: root/reviewer at first real owner walkthrough and after one month of use.

## Confirmation
Method: automated boundary test plus local live/UI receipt. Monitoring: relevant test suite and per-slice acceptance map. Success metric: all refusal cases pass; no silent fallback. Owner: coder tests, Astra independent review, root live verification. Load-bearing property: secret sentinel absent during preparation; failure prevents agent; kill failure stays visible. Required automated check: `packages/sandbox/src/__tests__/harness-preparation.test.ts`. Dependency outage produces explicit error, bounded cleanup and no readiness success; concurrent state changes use optimistic version/fingerprint checks.

Accepted trust boundary: installed source or surviving process may read the user FM key at agent phase. Preview records source admission; platform/shared keys remain excluded. Dedicated OS-user isolation and FM proxy are not prerequisites for this release.
