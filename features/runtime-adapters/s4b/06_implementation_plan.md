# S4b concrete Codex implementation plan
Inputs read: 01_requirements.md; 02_source_seams.md; 03_adr/001-add-codex-to-existing-runtime-boundary.md; 04_domain_model.md; 05_architecture.md; accepted mainbfdd825/product85776d2 (only test selector delta from reviewed0fce092); native event/auth-failure/image receipts; accepted S4a probe repair and previous reviews.
Status: XL planning, product not implemented. Autopilot GPT-6 Sol coder only; this refinement requires a separate Astra review. Root publishes exact accepted source/plan SHA before dispatch. No provider/VM/key actions from planner.

- TASK-1: FR-1, FR-2, FR-3, NFR-1, ADR-001. Add fixed server Claude/Codex descriptor/config resolver, optional bounded Codex asset file, runtime-aware admission/identity/settings endpoints. Initialize defaults once, never clobber another runtime from global projection on read. Reuse exact-generation/attempt CAS and immutable checkedAt/no revoked-PASS resurrection. Tests apps/api/src/__tests__/codex-runtime-db.test.ts and codex-runtime-config.test.ts prove A1/A2/A6, missing Codex asset preserves Claude, wrong runtime/asset refuses before sandbox, default-only writes preserve PASS and cross-runtime records remain unchanged.
- TASK-2: FR-1, FR-4, NFR-1, ADR-001. Add Codex v5 snapshot and neutral execution material plus canonical normalization for legacy Claude plans; runtime-specific recipe fingerprint/check and owned source loader/stager. Tests packages/sandbox/src/__tests__/execution-material.test.ts plus API codex-runtime-db tests prove A1/A3/A5/A7; source replacement/recipe edits respect all runtime defaults, task snapshot survives later edits, no false inner-Claude identity.
- TASK-3: FR-1, FR-4, FR-5, NFR-1, ADR-001. Runtime-aware keyless helper/profile init reuses observed configure.py/run-agent and one Bash/lifecycle. Codex config guard parses bounded TOML via maintained direct TS dependency; validate managed provider/model/gateway/env across the actual supported CODEX_HOME, project/ancestor .codex/config.toml and selected-profile layers; refuse unsupported override mechanisms and preserve supported additive skill config. Before FM, observe native codex marker/CLI/hash/profile, selected source/recipe and restored cwd/PATH. Tests packages/sandbox/src/__tests__/codex-runtime-adapter.test.ts, codex-profile-guard.test.ts, harness-prepare-runner.test.ts and harness-preparation.test.ts prove A3/A5/A7 plus cancellation at actual dispatch and gateway/CLI kill. Root refreshes genuinely changed helper asset manifests; no template mutation by coder.
- TASK-4: FR-1, FR-5, NFR-2, ADR-001. Focused Codex NDJSON parser uses actual recorded event structures and labelled derived fixtures. Preserve item IDs/recovered17/startup item.error as diagnostics, genuine turn.completed plus CLI0, fatal turn.failed/nonzero/missing terminal, bounded chunks/Unicode/errors. Tests packages/sandbox/src/__tests__/codex-event-parser.test.ts and fixture provenance cover A4; no regex-based fabricated auth classification or duplicate lifecycle.
- TASK-5: FR-2, FR-3, FR-6, NFR-2, ADR-001. Generalize existing A controls/API types for two real runtime settings and eligible pairs, preserve drafts and per-runtime defaults. Managed Codex personal probe reuses fixed keyless staged script, never model-written nonce/host preseed; actual internal executor/purpose protections reused. e2e/codex-runtime.spec.ts runs actual routes/DB with only external SDK substituted, checks check→manual/source/recipe task→snapshot/artifact/cleanup, independent global/per-runtime/default/override, failure/cancel/reload/no fallback. Add explicit test:e2e:codex command/config if gated; no silent skipped acceptance. Covers A1/A2/A5/A6/A7.
- TASK-6: NFR-2, FR-1, FR-2, FR-4, FR-5, FR-6. Final API/DB/parser/helper/web/browser/typecheck/build including mandatory S3 and S4a gates, independent returned-code review. Root real Codex personal check, selected passive sibling marker and selected single-root skill/admitted recipe, exact artifact, actual native tool results, cancel/startup failure and confirmed cleanup. Preserve Claude behavior/evidence with honest helper identity changes. Only passing Codex scope updates current docs by root; OpenCode/Hermes remain future. No live acceptance from old standalone native probes.

Sequence TASK-1→2→3→4→5→6 with matching tests per change. Reusing actual runtime-admission, validation-admission, TaskRepository, SandboxManager, source decoder, metadata, profile/cleanup/deadline/auth/crypto; no generic runner or queue. Direct dependency choice/lock targets and build-shipped assets must be verified without repository CWD. No app module/test >=700 lines; split by concern. No new image build assumed.

New modules/exports for K1: runtime-registry/getRuntimeDescriptor, runtime-configs/loadRuntimeConfigs; codex-execution-contracts/ExecutionSnapshotV5Schema/HarnessExecutionMaterialSchema; execution-material/executionMaterialOf; codex-runtime-adapter/codexArgv/codexCommandEnv; codex-event-parser/parseCodexStreamJson; codex-profile-guard/validateCodexProfile. Existing runtime/settings/validation symbols are reuse, not new names. Tests and fixture basenames are in expected targets. Additional exports or migrations require gate refresh before coding those changes.
Existing Next task detail route apps/web/src/app/(dashboard)/tasks/[id]/page.tsx is explicitly included for v5 display outside machine block because installed parser rejects valid punctuation. This exception does not remove returned-diff review.

## Amendments
AM-1: managed nonce probe remains staged-only. Confirmation: no result before native dispatch; wrong decoded24 bytes rejected → test `probe artifact absent before agent dispatch` in `packages/sandbox/src/__tests__/codex-runtime-adapter.test.ts`.
AM-2: runtime registration does not clobber defaults/checks. Confirmation: Codex default/read leaves Claude records untouched → test `Codex defaults preserve Claude check and default` in `apps/api/src/__tests__/codex-runtime-db.test.ts`.
AM-3: shared helper executable changes stale truthful identity. Confirmation: old helper fingerprint refuses; old historical snapshots still readable → test `legacy snapshot material remains readable` in `packages/sandbox/src/__tests__/execution-material.test.ts`.

EXPECTED_CODE_TARGETS:
- apps/api/src/services/runtime-registry.ts
- apps/api/src/services/runtime-configs.ts
- apps/api/src/services/runtime-admission.ts
- apps/api/src/services/validation-admission.ts
- apps/api/src/routes/personal-runtime.ts
- apps/api/src/routes/tasks.ts
- apps/api/src/routes/harness-library.ts
- apps/api/src/routes/harness-validation.ts
- apps/api/src/services/harness-selection.ts
- apps/api/src/services/harness-library.ts
- apps/api/src/services/harness-import.ts
- apps/api/src/services/harness-validation.ts
- apps/api/src/services/harness-preparation-state.ts
- apps/api/src/services/harness-preparation-config.ts
- apps/api/src/services/e2b-asset-observer.ts
- apps/api/src/services/e2b-factory.ts
- apps/api/src/services/task-repository.ts
- apps/api/src/services/execute-task.ts
- apps/api/src/app.ts
- apps/api/src/schemas.ts
- apps/api/src/__tests__/codex-runtime-db.test.ts
- apps/api/src/__tests__/codex-runtime-config.test.ts
- apps/api/src/__tests__/runtime-identity.test.ts
- apps/api/src/__tests__/runtime-launch.test.ts
- apps/api/src/__tests__/runtime-settings-db.test.ts
- apps/api/src/__tests__/personal-runtime-validation-db.test.ts
- apps/api/src/__tests__/personal-runtime-boundary.test.ts
- apps/api/src/__tests__/personal-runtime-availability.test.ts
- apps/api/src/__tests__/personal-runtime-fixture.ts
- apps/api/src/__tests__/harness-validation-db.test.ts
- packages/shared/src/codex-execution-contracts.ts
- packages/shared/src/execution-material.ts
- packages/shared/src/harness-contracts.ts
- packages/shared/src/harness-preparation-contracts.ts
- packages/shared/src/types/sandbox.ts
- packages/shared/src/index.ts
- packages/sandbox/src/codex-runtime-adapter.ts
- packages/sandbox/src/codex-event-parser.ts
- packages/sandbox/src/codex-profile-guard.ts
- packages/sandbox/src/sandbox-manager.ts
- packages/sandbox/src/harness-preparation.ts
- packages/sandbox/src/harness-source-staging.ts
- packages/sandbox/src/claude-runtime-adapter.ts
- packages/sandbox/src/claude-md-generator.ts
- packages/sandbox/src/index.ts
- packages/sandbox/assets/harness-prepare.py
- packages/sandbox/src/__tests__/codex-runtime-adapter.test.ts
- packages/sandbox/src/__tests__/codex-event-parser.test.ts
- packages/sandbox/src/__tests__/codex-profile-guard.test.ts
- packages/sandbox/src/__tests__/execution-material.test.ts
- packages/sandbox/src/__tests__/fixtures/codex-s4b-derived.json
- packages/sandbox/src/__tests__/harness-preparation.test.ts
- packages/sandbox/src/__tests__/harness-prepare-runner.test.ts
- packages/sandbox/src/__tests__/sandbox-manager.test.ts
- packages/sandbox/package.json
- package-lock.json
- apps/web/src/components/personal-runtime-panel.tsx
- apps/web/src/components/runtime-settings-a.tsx
- apps/web/src/components/task-execution-picker.tsx
- apps/web/src/components/task-create-dialog.tsx
- apps/web/src/lib/api-client.ts
- apps/web/src/types/api.ts
- e2e/codex-runtime.spec.ts
- e2e/fixture-server.ts
- playwright.codex.config.ts
- scripts/test-db.mjs
- scripts/copy-sandbox-asset.mjs
- package.json
- .env.example
