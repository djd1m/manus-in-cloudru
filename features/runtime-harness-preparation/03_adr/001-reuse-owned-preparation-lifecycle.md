# ADR-001: Reuse task lifecycle for owned keyless preparation

## Status
proposed under owner-approved S3 scope; reversible before implementation, revisit for distributed workers or required cryptographic created-build attestation.
## Context
S2 has owned immutable sources/v2 passive snapshots but no recipe or durable cleanup. Existing SDK supports per-command env and owned sandbox ID/kill. Actual SDK cannot attest created build; root accepted observed operator identity. FR-1 through FR-9 require real preparation without a new platform.
## Drivers and options
| Option | Benefit | Cost |
| --- | --- | --- |
| Shared preparation/lifecycle module, one validation table, task cleanup fields and current Fastify/Prisma | reuses owner/terminal/source semantics, no new service | in-process execution stops on restart; durable reconciliation only |
| External workflow queue/service and standalone preparation aggregate | independent scaling/retries | extra infrastructure, duplicate cleanup/authorization and replay risks without measured need |
| Treat installer exit0 as ready in current credentialed guest | small code diff | exposes FM during validation and cannot truthfully clean/recover |
## Decision
Choose shared keyless preparation operation with one HarnessValidation table and additive Task/HarnessRevision fields. Create env has no credentials; initialize existing observed native profile without changing images; run selected recipe once in a fresh task sandbox and inject FM only at CLI. Preserve unresolved cleanup through result/delete/restart/admission. Use operator-observed-build-v1 and explicit npm-bootstrap profile. No universal native-format installer or safety attestation.
## Consequences
Accepted downside: host process failure ends execution and requires cleanup rather than replay; mutable-tag TOCTOU/ABA remains under operator lifecycle assumption; VM npm /32 scope is broader than guest hostname policy. Mitigate by fresh owned sandboxes, bounded recovery, exact versioned fingerprints and refusal on observed drift. Review after first real recipe/task acceptance; root owns follow-up. Other runtimes/personally validated model connectivity stay S4.
## Confirmation
Method: real DB lifecycle tests, local helper trusted-fixture tests, injected SDK failures and root actual E2B artifact/cleanup. Success: foreign IDs/stale identity/cancel cannot start user code; validation has no FM; unresolved cleanup is retained. Owner: Autopilot tests, independent Astra review, root live. Monitoring: required suites and scoped OpenSpec evidence. Required automated checks: apps/api/src/__tests__/harness-validation-db.test.ts, packages/sandbox/src/__tests__/harness-preparation.test.ts, packages/sandbox/src/__tests__/sandbox-lifecycle.test.ts. These checks cover failure/load race boundaries; unavailable external E2B yields explicit outcome, no simulated ready.
