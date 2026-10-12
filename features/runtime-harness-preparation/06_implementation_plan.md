# S3 concrete implementation plan

Inputs read: 01_requirements.md; 03_adr/001-reuse-owned-preparation-lifecycle.md; 03.5_quality_risks.md; 04_domain_model.md; 05_architecture.md; parent S3-AUTOPILOT.md, S3-INDEPENDENT-PLAN-REVIEW.md and S3-TEMPLATE-IDENTITY.md; accepted S2 product f4385bd58cb4e591d05347626fdacd6d0bda5ce1, re-inspected in current main a915f1d2ed66b553a0b63787b0ec4d8d7b7fb569.
Status: proposed XL implementation. Accepted S2 and focused independent GO are established; root supplies final publication SHA in the dispatch tool body after committing this bundle. Coder Autopilot GPT-6 Sol only; root owns live credentials and operator config. No feature readiness claimed.

## Goal and tasks
- TASK-1: FR-1, FR-6, NFR-1, ADR-001. Add recipe JSON, one HarnessValidation table and additive task cleanup/deadline fields. Versioned v3 snapshot preserves v1/v2. Extend actual HarnessLibrary/HarnessImportService to retain recipe on overlay/source edits; new source fingerprint stales validation. Test A1/A2 in apps/api/src/__tests__/harness-preparation-state.test.ts and harness-validation-db.test.ts. Additive migration with explicit legacy cleanup policy, never falsely confirmed old cleanup.
- TASK-2: FR-3, FR-4, ADR-001. Operator config and E2B asset observer, pure fingerprint/eligibility. Preserve FM/DNS defaults; recipes use explicit npm-bootstrap. Observed tag/ready/templateId/CLI/file hashes enforce A7 before user code, imageDigest null. Tests apps/api/src/__tests__/harness-preparation-config.test.ts, e2b-asset-observer.test.ts and e2b-factory.test.ts. Reuse existing guest configure/launcher via managed app helper; no image deployment.
- TASK-3: FR-2, FR-7, FR-8, ADR-001. Shared lifecycle awaits pending-create/ID persistence, retains late create callback and prior cancel. Terminal/nonterminal cleanup persists, blocks admission/deletion and reconciles after restart. Fixed total task deadline and separate finite cleanup retry. Tests packages/sandbox/src/__tests__/sandbox-lifecycle.test.ts and apps/api/src/__tests__/harness-validation-db.test.ts prove A4/A5/A6, delete/cancel/lateID races, legacy distinction and bounded retry. No queue/service.
- TASK-4: FR-5, FR-8, ADR-001. Managed Python helper and shared keyless preparation operation. Same profile/Bash/cwd/env, bounded logs and structured handoff; no user code on API host. Tests packages/sandbox/src/__tests__/harness-preparation.test.ts and harness-prepare-runner.test.ts prove A3/A4/A6, syntax-only vs checked, nonzero/heredoc/export/cd/exit, protected env, no fake stdout success, remaining budget and build-shipped assets outside repo CWD.
- TASK-5: FR-2, FR-7, NFR-1, ADR-001. Typed authenticated recipe/validation API, owner-lock admission, strongly referenced jobs, bounded coalesced logs/cursor, cancel/reconciliation. Tests apps/api/src/__tests__/harness-validation.test.ts and harness-validation-db.test.ts prove A1/A2/A5, foreign rows, stale late success, duplicate admission, reload/log limits, terminal cleanup and DELETE conflict. Reuse source decoder/FM settings; no key/model edits.
- TASK-6: FR-1, FR-6, FR-7, FR-8, ADR-001. Extend TaskRepository.loadSelectedSource and stageHarnessSource through explicit validated v3 binding, preserving v2 passive checks. createSelectedTask/default/list share eligibility. Fresh task reruns recipe once then injects FM into CLI command; persist independent cleanup and old terminal/artifact semantics. Tests apps/api/src/__tests__/harness-recipe-execution.test.ts, execute-task.test.ts and packages/sandbox/src/__tests__/sandbox-manager.test.ts cover A1/A2/A3/A4/A5/A6/A7, source mismatch and selected source/context. No blanket native-ready conversion.
- TASK-7: FR-9, NFR-1. Compact advanced recipe editor/validation polling in existing A, real step/log/cancel/cleanup/stale/reload, explicit use/default and conflict recovery; no CSV metadata. Tests apps/web/src/components/harness-recipe-editor.test.tsx and e2e/harness-preparation.spec.ts cover overlay/name preservation, stale executable edits, blocked cleanup, keyboard/mobile and task-only choice.
- TASK-8: NFR-2, FR-3, FR-4, FR-5, FR-6, FR-7, FR-8, FR-9. Independent code review, final scoped tests/typecheck/build; root actual offline failure/cancel/timeout, pinned npm INSTALL beyond pack, combined policy, actual Claude profile/cwd/env, exact artifact and cleanup. Only then scoped OpenSpec/evidence/docs:check. No S4/S5 readiness claim.

## Dependency order, checkpoints and risks
TASK-1 through TASK-8 sequential; write matching tests per task. Coder returns coherent slice, no placeholder validation UI. Root operator metadata/live environment can proceed independently. Before dispatch: accepted S2 head, focused independent review, actual-head K1 and installed K2. After final diff: npm run test:api, test:db, test:sandbox, test:web, test:e2e, typecheck, build:api, build:web; sandbox asset build/resolve check. Root alone records final tested source evidence. Risk mitigations in 03.5_quality_risks.md are acceptance requirements, not simulated passes.
The existing Next task detail route apps/web/src/app/(dashboard)/tasks/[id]/page.tsx is an additional TASK-6 target outside the machine block because installed K2 rejects valid route punctuation. Existing modules measured below700 LOC; do not grow over-limit test files, use focused new tests.

## Amendments
AM-1 (review): terminal unresolved cleanup retains durable identity/admission. Confirmation: kill-failed success cannot be deleted → test `terminal cleanup retains owner slot and refuses deletion` in `apps/api/src/__tests__/harness-validation-db.test.ts`.
AM-2 (root): operator-observed identity replaces unavailable image attestation. Confirmation: drift prevents user code → test `observed asset mismatch prevents preparation` in `apps/api/src/__tests__/e2b-asset-observer.test.ts`.
AM-3 (deadline): CLI receives remaining budget. Confirmation: preparation cannot renew budget → test `preparation consumes the original task deadline` in `packages/sandbox/src/__tests__/sandbox-lifecycle.test.ts`.
AM-4 (UX): names/overlay do not stale preparation. Confirmation: fingerprint unchanged → test `overlay and name preserve preparation fingerprint` in `apps/api/src/__tests__/harness-preparation-state.test.ts`.

EXPECTED_CODE_TARGETS:
- packages/db/prisma/schema.prisma
- packages/db/prisma/migrations/202610120003_harness_preparation/migration.sql
- packages/shared/src/harness-preparation-contracts.ts
- packages/shared/src/harness-contracts.ts
- packages/shared/src/types/sandbox.ts
- packages/shared/src/index.ts
- apps/api/src/services/harness-preparation-config.ts
- apps/api/src/services/harness-preparation-state.ts
- apps/api/src/services/harness-source-access.ts
- apps/api/src/services/harness-validation.ts
- apps/api/src/services/e2b-asset-observer.ts
- apps/api/src/services/e2b-factory.ts
- apps/api/src/services/harness-library.ts
- apps/api/src/services/harness-import.ts
- apps/api/src/services/harness-selection.ts
- apps/api/src/services/task-repository.ts
- apps/api/src/services/execute-task.ts
- apps/api/src/routes/harness-validation.ts
- apps/api/src/routes/harness-library.ts
- apps/api/src/routes/tasks.ts
- apps/api/src/app.ts
- apps/api/src/config.ts
- apps/api/src/__tests__/harness-preparation-config.test.ts
- apps/api/src/__tests__/harness-preparation-state.test.ts
- apps/api/src/__tests__/harness-validation.test.ts
- apps/api/src/__tests__/harness-validation-db.test.ts
- apps/api/src/__tests__/e2b-asset-observer.test.ts
- apps/api/src/__tests__/harness-recipe-execution.test.ts
- apps/api/src/__tests__/e2b-factory.test.ts
- apps/api/src/__tests__/execute-task.test.ts
- apps/api/src/__tests__/test-helpers.ts
- packages/sandbox/src/harness-preparation.ts
- packages/sandbox/src/sandbox-lifecycle.ts
- packages/sandbox/src/harness-source-staging.ts
- packages/sandbox/src/sandbox-manager.ts
- packages/sandbox/src/claude-md-generator.ts
- packages/sandbox/src/index.ts
- packages/sandbox/assets/harness-prepare.py
- packages/sandbox/package.json
- packages/sandbox/src/__tests__/harness-preparation.test.ts
- packages/sandbox/src/__tests__/harness-prepare-runner.test.ts
- packages/sandbox/src/__tests__/sandbox-lifecycle.test.ts
- packages/sandbox/src/__tests__/sandbox-manager.test.ts
- apps/web/src/components/harness-recipe-editor.tsx
- apps/web/src/components/harness-validation-status.tsx
- apps/web/src/components/harness-recipe-editor.test.tsx
- apps/web/src/components/runtime-settings-a.tsx
- apps/web/src/components/task-create-dialog.tsx
- apps/web/src/components/task-execution-picker.tsx
- apps/web/src/lib/api-client.ts
- apps/web/src/types/api.ts
- e2e/harness-preparation.spec.ts
- e2e/fixture-server.ts
- scripts/test-db.mjs
- .env.example
