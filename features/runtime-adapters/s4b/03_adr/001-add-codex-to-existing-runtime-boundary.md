# ADR-001: Add Codex through existing runtime/readiness boundaries
## Status
proposed under accepted S4a0fce092; planning gates recorded separately, independent reviewer and root publication still required.
## Context and options
S4a implements Claude-specific settings/admission/manager/helper. Copying them repeats lifecycle races; merely changing a selector leaves Claude parser/config/default semantics wrong.
| Option | Benefit | Cost |
| --- | --- | --- |
| Fixed descriptor dispatch + shared readiness/lifecycle, dedicated Codex parser/config hooks | actual end-to-end capability without new platform | deliberate hardcoded seam refactor and per-runtime config proof |
| Copy Claude services/runner per runtime | isolated coding | duplicated cleanup/authority and defaults drift |
| Change template/outer runtime flag only | tiny diff | wrong native stream/profile and fabricated execution identity |
## Decision
Choose descriptor dispatch, actual runtime-admission reuse and runtime-neutral new Codex material while retaining legacy Claude snapshots. Per-runtime defaults independent of global default. Existing native local gateway lifecycle preserved. No global check resets from registering Codex; actual changed executable identities stale honestly.
## Consequences
Accepted downside: one refactor spans shared seams and needs Claude/S3 regression plus Codex actual check/task/source/recipe/artifact/cancel proof. Observed asset identity retains TOCTOU limitation. Root owns manifest/live work; coder tests, Astra reviews. Required test areas: runtime-admission/default isolation, Codex parser derived fixtures, keyless native profile/gateway config, shared lifecycle/artifact; exact target/test file gates finalized after accepted source.

Required automated confirmation: apps/api/src/__tests__/codex-runtime-db.test.ts, packages/sandbox/src/__tests__/codex-event-parser.test.ts and e2e/codex-runtime.spec.ts. Root observes actual Codex profile/source/artifact/cancel after local tests; existing native receipts are parser/planning inputs, not product acceptance.

## Confirmation
Method: real DB default/check isolation, derived native parser fixtures, keyless profile tests and root actual Codex native task/source/artifact/cleanup receipt. Success metric: no cross-runtime PASS/default overwrite, no fallback, exact selected source artifact and confirmed cleanup. Owner: Autopilot implementation/tests, independent Astra review, root live/operator manifests. Monitoring: required regressions and scoped OpenSpec evidence, reconsider after first live Codex slice or concrete lifecycle drift. Required automated test: `apps/api/src/__tests__/codex-runtime-db.test.ts` plus `packages/sandbox/src/__tests__/codex-event-parser.test.ts` and `e2e/codex-runtime.spec.ts`.
