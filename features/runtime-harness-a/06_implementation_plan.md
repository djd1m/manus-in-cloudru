# Runtime/harness A — sequential implementation plan

Status: pre-code plan. Overall XL; independently releasable slices L. Scope is full approved A, not stopping after Claude foundation. B/C are future views, not current mandatory screens.
Inputs read: 01_requirements.md; 02_research.md; 03_adr; 03.5_quality_risks.md; 04_domain_model.md; 05_architecture.md; AGENTS.md; current API/Prisma/shared/sandbox code; approved design and import/MCP research.

## Goal state
Current: Claude-only execution, one operator template, per-user encrypted FM credentials, no persisted harness. Target: A interface, shared owned library/defaults, pinned task selections, source-first imports, real keyless recipe validation, native adapters for Claude/Codex/OpenCode/Hermes with actual availability evidence. Existing owner model unchanged. Web search/fetch follows its explicit separate activation gate.

## Tasks and dependency order
- TASK-1 / S1: Implement FR-1, FR-2, FR-3, FR-10, NFR-1, NFR-2 and ADR-001: one coherent vertical slice of manual text harnesses, per-runtime defaults, immutable task snapshots and A UI, using existing Claude execution. Dependencies: host source admission, K1/K2 and ideation convergence. Files: shared harness-contracts, Prisma additive migration, harness-library/routes, harness-selection, task schema/repository/route/executor, web runtime-settings-a/task-execution-picker and existing API client/settings/composer. Tests: apps/api/src/__tests__/harness-selection.test.ts (A1 foreign IDs and A6 immutable revision), apps/api/src/__tests__/harness-library.test.ts (concurrent writes/default deletion), apps/web/src/components/runtime-settings-a.test.tsx (A8 task choice vs defaults), e2e/runtime-harness.spec.ts (reload/create/run/artifact). Success: a saved manual harness instruction is passed as untrusted user instruction to real Claude task and snapshot displayed; other runtimes visibly unavailable pending adapters. No false web-search capability in base set. Architecture/refinement/completion. Risk: preserve old tasks and existing no-preference behavior; no existing FM row edits. Update live diagnostic model input to configurable current M2.5 default and settings-form selectors so root can test without changing owner data.
- TASK-2 / S2: Implement FR-4, FR-5, NFR-1 and ADR-003 source-first import for catalogue/manual/SKILL.md/ZIP/public Git pinned commit. Depends TASK-1. Files: harness-import service/routes, bounded archive/source resolver, source-first dialog, import tests. Preview/confirm are owned, digest-bound and expiring; confirm must not refetch floating source. Explicit unsupported executable/native status until supported preparation; imported file names never become shell arguments. Tests: apps/api/src/__tests__/harness-import.test.ts proves A4 traversal/symlink/bomb/SSRF/redirect/private IP/DNS rebinding rejection and no execution, plus preview mutation expiry. Success: real file/ZIP and public pinned reference imported and usable as text on Claude with provenance. Native contents preserved with honest incompatible reason. Refinement/completion.
- TASK-3 / S3: Implement FR-6, FR-7, FR-8, NFR-1 and ADR-002: shared keyless preparation and durable validation API/UI, then actual-task recipe consumption. Depends TASK-2. Files: harness-validation service/routes, harness-preparation module/tests, Prisma migration, E2B factory/manager seam, launcher/profile init, advanced recipe editor. Recipe uses single Bash session, stop-on-error and bounded output; syntax check runs in keyless sandbox, never user shell on API host. Tests: packages/sandbox/src/__tests__/harness-preparation.test.ts proves A2 fingerprint invalidation; A5 absent secret sentinels and truthful kill failure; A7 failure/cancel/timeout prevents agent; validation DB/API test covers restart reconciliation and owner IDs. Success: local live pass and failure recipes, cancel during create, retry in fresh sandbox, confirmed kill or visible pending status, cwd/env handed to CLI. Preview explicitly states trusted executable source can access user FM credential during agent phase; keyless preparation is not post-start credential isolation. Refinement/completion.
- TASK-4 / S4: Implement FR-9, FR-10, NFR-3 and ADR-003 sequential runtime adapter releases: Claude refactor first, then Codex, OpenCode, Hermes. Depends TASK-3. Files: runtime-adapters registry, focused adapters/parsers, sandbox-manager routing, template launchers/config and adapter tests. Replace hardcoded M3 context 524288 with validated selected-model metadata (M2.5 196608 as confirmed catalogue input), preserving model and avoiding invented metadata; test known and unknown models. Inspect existing feasibility images; do not recreate unrelated infrastructure. Tests: packages/sandbox/src/__tests__/runtime-adapters.test.ts proves A3 no fallback and A6 active-only native profile; each adapter tests terminal result/error/nonzero/stream boundary and artifact collection, plus actual native tool result/error shapes (including Claude user.message.content[].tool_result), not only tool calls or terminal messages. Root live matrix per runtime uses unchanged owner M2.5 profile and confirms task selection, control skill/profile loading, cancellation and cleanup. Success: all technically compatible requested runtimes enabled with receipts; incompatible combination remains an explicit unresolved delivery dependency, never treated as completed merely because disabled. Refinement/completion.
- TASK-5 / S5: Implement FR-11 and NFR-1 as separately gated external MCP search/fetch capability after adapter basics, using docs/design/mcp-web-access constraints. Depends TASK-4; provider account/quota/no-overage and approved deployment reachability must be established by root before activation. Coder may implement fake-provider-tested gateway, per-task scoped capability, atomic global/task budgets and runtime MCP config without keys. Tests: apps/api/src/__tests__/web-capability.test.ts for ownership, SSRF and concurrent quotas; adapter contract tests for tool schemas/structured results/errors. Success: local real runtime/provider tool round trip with source citations and artifact, no guest shared key; otherwise report blocked capability precisely. Automation/profiles/monitors remain out of scope. Refinement/completion.
- TASK-6 / acceptance: Implement NFR-3, NFR-4 and verify FR-1 through FR-11 against acceptance map after each slice, not one final mega-merge. Root runs real mobile/desktop A flow and allowed Cloud.ru/E2B matrix; independent Astra code-quality/security/product review and L/XL fleet QE close findings. Tests: API/sandbox/web + real DB ownership tests + e2e/runtime-harness.spec.ts, npm run typecheck, relevant build, npm run docs:check. Only actual passing tested scope updates docs/evidence/feature-manifest.json via existing docs tooling. OpenSpec future behavior stays proposed until code/tests exist. Completion.

K2 parser limitation: installed checker rejects parentheses as markdown residue, so existing Next routes `apps/web/src/app/(dashboard)/settings/page.tsx` and `apps/web/src/app/(dashboard)/tasks/[id]/page.tsx` is explicitly an additional TASK-1 code target here; it cannot be represented in the trailing machine block without changing the installed gate. Host must include it in target/diff review. This exception does not remove the target. Further adapter-specific filenames must be added and K1/K2 rerun before their slice.

S2 concrete dispatch: `S2-AUTOPILOT.md` specializes TASK-2 against reviewed S1, with source/overlay separation, immutable owned previews, pinned outbound connections, archive bounds and actual selected-source task consumption. Its base is provisional until root substitutes accepted S1 head; existing S1 names must not be treated as new in K1. Only catalogue/manual/SKILL.md/ZIP/public pinned Git are promised in S2; native executable sources are preserved and blocked until S3/S4. Public Git host adapters initially cover GitHub and GitLab.com with explicit reasons for unsupported hosts.

## Parallel groups and checkpoints
Coding deliberately sequential by slice: shared schema/contracts avoid conflicting remote changes. Host may prepare clean source and local test environment independently. Each S4 runtime is a separate brief/commit after prior adapter review. Never send secrets remotely. No automatic deadline truncation: owner absence authorizes continued work, not lower acceptance criteria.
At each dispatch: refresh source head, dz recall, K1 for new names, K2 --tier=L/XL --require-requirements, ideation closure, bounded brief. At return: inspect actual diff, run appropriate tests, independent Astra review/focused verification, local live receipt when required, docs drift check, then merge/publish via host authorization. New names/changed acceptance require plan and gates refresh.

## Risk assessment
Critical mitigation table: 03.5_quality_risks.md. Reuse auth, crypto, e2b transport and task completion; do not add a service bus or generic plugin marketplace. If runtime cannot use current model, root reports exact incompatibility and works compatible protocol adapter without silently changing profile. If GitLab admission/auth unavailable, keep briefs ready and host resolves admission; latest owner requires Autopilot coder so no silent local coding fallback.

## Amendments
AM-1 (owner approved A with future B/C): centralize selection/defaults in API/domain. Confirmation: task override does not mutate saved default → test `task override preserves saved default` in `apps/web/src/components/runtime-settings-a.test.tsx` (fails if reverted).
AM-2 (owner advanced startup recipes): no real validation readiness from mock success. Confirmation: keyless preparation has no FM secret → test `preparation receives no provider credentials` in `packages/sandbox/src/__tests__/harness-preparation.test.ts` (fails if reverted).
AM-3 (owner current FM profile): preserve M2.5 setting across runtime changes. Confirmation: changing runtime does not write FM model → test `runtime change preserves FM model` in `apps/api/src/__tests__/harness-selection.test.ts` (fails if reverted).

EXPECTED_CODE_TARGETS:
- packages/db/prisma/schema.prisma
- packages/db/prisma/migrations/202610120001_runtime_harness/migration.sql
- packages/shared/src/harness-contracts.ts
- packages/shared/src/index.ts
- packages/shared/src/types/sandbox.ts
- apps/api/src/services/harness-library.ts
- apps/api/src/services/harness-selection.ts
- apps/api/src/services/harness-import.ts
- apps/api/src/services/harness-validation.ts
- apps/api/src/routes/harness-library.ts
- apps/api/src/routes/harness-import.ts
- apps/api/src/routes/harness-validation.ts
- apps/api/src/services/web-capability.ts
- apps/api/src/routes/web-capability.ts
- apps/api/src/services/task-repository.ts
- apps/api/src/services/execute-task.ts
- apps/api/src/routes/tasks.ts
- apps/api/src/schemas.ts
- apps/api/src/app.ts
- apps/api/src/config.ts
- apps/api/src/__tests__/harness-selection.test.ts
- apps/api/src/__tests__/harness-library.test.ts
- apps/api/src/__tests__/harness-http-db.test.ts
- apps/api/src/__tests__/harness-route-validation.test.ts
- apps/api/src/__tests__/test-helpers.ts
- apps/api/src/__tests__/task-endpoints.test.ts
- apps/api/src/__tests__/harness-import.test.ts
- apps/api/src/__tests__/harness-validation.test.ts
- apps/api/src/__tests__/web-capability.test.ts
- packages/sandbox/src/harness-preparation.ts
- packages/sandbox/src/runtime-adapters.ts
- packages/sandbox/src/sandbox-manager.ts
- packages/sandbox/src/claude-md-generator.ts
- packages/sandbox/src/__tests__/harness-preparation.test.ts
- packages/sandbox/src/__tests__/runtime-adapters.test.ts
- apps/web/src/components/runtime-settings-a.tsx
- apps/web/src/components/runtime-settings-a.test.tsx
- apps/web/src/components/task-execution-picker.tsx
- apps/web/src/components/harness-source-dialog.tsx
- apps/web/src/components/harness-recipe-editor.tsx
- apps/web/src/components/task-create-dialog.tsx
- apps/web/src/lib/api-client.ts
- apps/web/src/types/api.ts
- e2b-template/run-agent.py
- e2b-template/runtime-profile.py
- scripts/diagnostics/e2b-live-ui.mjs
- scripts/test-db.mjs
- apps/web/vitest.config.ts
- e2e/runtime-harness.spec.ts
- packages/shared/src/harness-source-contracts.ts
- apps/api/src/services/harness-source-store.ts
- apps/api/src/services/external-source-fetch.ts
- apps/api/src/services/public-git-source.ts
- apps/api/src/services/harness-archive.ts
- apps/api/src/services/harness-catalog.ts
- apps/api/src/catalog/document/SKILL.md
- apps/api/src/catalog/review/SKILL.md
- packages/sandbox/src/harness-source-staging.ts
- apps/api/src/__tests__/harness-import-db.test.ts
- apps/api/src/__tests__/external-source-fetch.test.ts
- apps/api/src/__tests__/harness-archive.test.ts
- apps/api/src/__tests__/public-git-source.test.ts
- packages/sandbox/src/__tests__/harness-source-staging.test.ts
- apps/web/src/components/harness-source-dialog.test.tsx
- e2e/harness-import.spec.ts
- packages/db/prisma/migrations/202610120002_harness_sources/migration.sql
- apps/api/package.json
- package-lock.json
- e2e/fixture-server.ts
