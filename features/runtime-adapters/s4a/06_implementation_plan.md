# S4a concrete Claude/personal runtime plan
Inputs read: 01_requirements.md; 03_adr/001-reuse-internal-task-for-personal-check.md; 03.5_quality_risks.md; 04_domain_model.md; 05_architecture.md; accepted S3 product971b455 with test-only b4299d1, current mainb562bc6 source, actual native shape receipts and root-reviewed S4 policy. Current census records actual head if root advances docs.
Status: planning ready for independent review after K1/K2; no code/activation. Full S4 remains Claude→Codex→OpenCode→Hermes sequential vertical slices; this exact plan covers first only.

- TASK-1: FR-2, FR-3, FR-5, NFR-1, ADR-001. Add settings generation, owned UserRuntimeSetting/PersonalRuntimeValidation and internal Task purpose. Migrate Claude default enabled/unchecked without PASS. Extend both S3 preparation and personal-check admission through shared query; preserve lifecycle/deletion. Tests apps/api/src/__tests__/personal-runtime-validation-db.test.ts prove A1/A2/A6/A7 and historical generation/cleanup behavior.
- TASK-2: FR-3, FR-4, FR-6, ADR-001. Capture exact settings/credential/check authority in short owner transaction; model metadataM2.5=196608 and no-rowdefaultM2.5, existingrow values/key unchanged. Refactor existing createSelectedTask into reusable tx plan resolver, new runtime-launch owns auth+snapshot creation; no pre-resolve/reread race. Tests apps/api/src/__tests__/runtime-launch.test.ts, runtime-settings-db.test.ts and model-metadata.test.ts prove A2/A3/A4 including samegenerationAafterB, delete/recreate, settings ordering, default-only edits preserving PASS and no network underlock.
- TASK-3: FR-1, FR-4, FR-6, ADR-001. Introduce Claude adapter and typed v4 authorization/plan accessor while retaining S1/S2/S3 plan semantics. Use selected context metadata in both passive/prepared actualCLI and helper; observedasset prechecks and FM injection after keyless profile setup. Preserve S3 PATH restoration/native settings guards and deadline/collector/cleanup. Tests packages/sandbox/src/__tests__/claude-runtime-adapter.test.ts, harness-preparation.test.ts and sandbox-manager.test.ts prove A3/A4/A7 with legacy snapshots/source/recipe cases.
- TASK-4: FR-1, NFR-2. Fix Claude user.tool_result/callID and bounded result parsing, recovered tool errors and fatal is_error irrespective subtype. Test packages/sandbox/src/__tests__/claude-event-parser.test.ts with clearly derived synthetic fixtures/provenance in packages/sandbox/src/__tests__/fixtures/claude-s4a-derived.json, exercising A5 and chunk/duplicate/unknown cases. No fabricated raw capture, no global invalidkey label for generic400.
- TASK-5: FR-2, FR-3, FR-5, NFR-1, ADR-001. Add authenticated personal runtime settings/check/cancel/cleanup endpoints; private internal probe creation runs actual shared executor. Filter internal purpose in user task routes/WS/download and list queries, safe validation DTO only. Shared startup reconciliation/late-outcome CAS, no auto retries/poll provider/no TTL. Tests apps/api/src/__tests__/personal-runtime-validation.test.ts and personal-runtime-validation-db.test.ts prove A1/A2/A6/A7 and real app dependency registration.
- TASK-6: FR-2, FR-7, NFR-1. Personal runtime A panel and readiness-aware task/default picker, no readyglobalshortcut/no fallback; checkedAt/reason/cancel/reload, retain FM slow-load and dirty recipe/task drafts. RuntimeSetting and existing globalClaude preference/default transactionally align; harness delete considers both. Tests apps/web/src/components/personal-runtime-panel.test.tsx, e2e/personal-runtime.spec.ts and e2e/settings-load-race.spec.ts prove A1/A2/A4 without extra wizard/B/C UI.
- TASK-7: NFR-2, FR-1, FR-2, FR-5, FR-6, FR-7. Final local API/DB/parser/sandbox/web/default+mandatoryS3browser/typecheck/build, independent returned-code review and root real personalClaudecheck→selectedsource/task→artifact plus cancel/cleanup. S3 preparation proof stays distinct; no other-runtime/MCP pass. Only tested new scope updates own OpenSpec/docs via root. No S3 currentbaseline edit by planner.

## Sequence and gates
TASK-1→2→3→4→5→6→7; matching tests written perchange. No code until independent concrete GO and root publicationSHA, K1 actualsource and K2XL --require-requirements PASS. Refine source if newer product code arrives, never infer gate from old receipts. Coder Autopilot GPT-6 Sol; root credentials/live tests. Required final commands test:api/test:db/test:sandbox/test:web/test:e2e/test:e2e:preparation/typecheck/build:api/build:web. Add explicit personal-runtime realAPI browser command if conditionally gated, never accept skipped case as pass.
Next route apps/web/src/app/(dashboard)/tasks/[id]/page.tsx is an explicit additional target for v4 detail outside machine list due valid punctuation rejected by installed K2. S3 observed helper/assets remain the actual source, no deployment of image from repository file assumed. Do not grow >=700line files; focused suites needed.

## Amendments
AM-1 (root noTTL): latest exact attempt controls identity-based readiness. Confirmation: A cannot invalidateB → test `old same-generation check cannot revoke newer success` in `apps/api/src/__tests__/personal-runtime-validation-db.test.ts`.
AM-2 (root launch boundary): short serialized capture before network. Confirmation: ordered settings edits use correctauthority → test `launch captures authority before releasing owner lock` in `apps/api/src/__tests__/runtime-launch.test.ts`.
AM-3 (native evidence): subtype success cannot override errorflag. Confirmation: observed failure parsed → test `result success subtype with is_error is failure` in `packages/sandbox/src/__tests__/claude-event-parser.test.ts`.

EXPECTED_CODE_TARGETS:
- packages/db/prisma/schema.prisma
- packages/db/prisma/migrations/202610130001_personal_runtime/migration.sql
- packages/shared/src/personal-runtime-contracts.ts
- packages/shared/src/harness-contracts.ts
- packages/shared/src/types/sandbox.ts
- packages/shared/src/index.ts
- apps/api/src/services/runtime-settings.ts
- apps/api/src/services/personal-runtime-validation.ts
- apps/api/src/services/runtime-launch.ts
- apps/api/src/services/validation-admission.ts
- apps/api/src/services/model-metadata.ts
- apps/api/src/services/fm-settings.ts
- apps/api/src/services/harness-validation.ts
- apps/api/src/services/harness-preparation-state.ts
- apps/api/src/services/harness-selection.ts
- apps/api/src/services/harness-library.ts
- apps/api/src/services/task-repository.ts
- apps/api/src/services/execute-task.ts
- apps/api/src/routes/personal-runtime.ts
- apps/api/src/routes/tasks.ts
- apps/api/src/routes/harness-library.ts
- apps/api/src/routes/fm-settings.ts
- apps/api/src/routes/ws-stream.ts
- apps/api/src/schemas.ts
- apps/api/src/app.ts
- apps/api/src/__tests__/personal-runtime-validation.test.ts
- apps/api/src/__tests__/personal-runtime-validation-db.test.ts
- apps/api/src/__tests__/runtime-launch.test.ts
- apps/api/src/__tests__/runtime-settings-db.test.ts
- apps/api/src/__tests__/model-metadata.test.ts
- apps/api/src/__tests__/fm-settings.test.ts
- apps/api/src/__tests__/fm-settings-db.test.ts
- apps/api/src/__tests__/test-helpers.ts
- packages/sandbox/src/claude-runtime-adapter.ts
- packages/sandbox/src/sandbox-manager.ts
- packages/sandbox/src/harness-preparation.ts
- packages/sandbox/src/harness-source-staging.ts
- packages/sandbox/src/claude-event-parser.ts
- packages/sandbox/src/claude-md-generator.ts
- packages/sandbox/src/index.ts
- packages/sandbox/src/__tests__/claude-runtime-adapter.test.ts
- packages/sandbox/src/__tests__/claude-event-parser.test.ts
- packages/sandbox/src/__tests__/fixtures/claude-s4a-derived.json
- packages/sandbox/src/__tests__/harness-preparation.test.ts
- packages/sandbox/src/__tests__/sandbox-manager.test.ts
- apps/web/src/components/personal-runtime-panel.tsx
- apps/web/src/components/personal-runtime-panel.test.tsx
- apps/web/src/components/runtime-settings-a.tsx
- apps/web/src/components/task-create-dialog.tsx
- apps/web/src/components/task-execution-picker.tsx
- apps/web/src/lib/api-client.ts
- apps/web/src/types/api.ts
- e2e/personal-runtime.spec.ts
- e2e/settings-load-race.spec.ts
- e2e/fixture-server.ts
- scripts/test-db.mjs
- package.json
