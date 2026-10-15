# S4d Hermes implementation plan — PROVISIONAL / NO GATES RUN

Inputs read: 01_requirements.md, PREREQUISITES.md, PINNED-SOURCE-NOTES.md, AUTOPILOT.md, inherited03_adr/002-inherit-shared-native-lifecycle.md, parent ADR-002, 05_architecture.md; actual OpenCode candidate35328e445bac0c913ac36ed040499a82ce0b27c3 source through git objects. Candidate is not accepted S4c. This draft must be rebound after published OpenCode acceptance; K1/K2, independent plan GO and dispatch are explicitly pending. It does not change global OpenSpec/map/hash files.

Provisional tier XL, one native vertical across existing shared ownership/lifecycle/config/parser/UI, >30 targets. No new system architecture or personal-validation DB model. Root/s2 separately review this draft. Output-policy draft choice is native default/no new cap; if root chooses32000 wire budget, amend explicit contract/identity/tests before gates, with compressor distinction preserved.

## Sequential tasks

- TASK-1: FR-1, FR-3, FR-4, FR-8, NFR-1, ADR-002; extend fixed registry/config/types with Hermes and explicit snapshotV7 using neutral material/current check/FM authority. Preserve old snapshot reads/current launch refusal, independent defaults and source/recipe/delete/history guard branches; new row disabled/unchecked. Exact observed CLI first-line handling replaces inappropriate generic first-token comparison only for Hermes. Tests apps/api/src/__tests__/hermes-runtime-identity.test.ts and apps/api/src/__tests__/hermes-runtime-db.test.ts cover A1/A2/A7/A8 with actual old/current identity, literal unknown version, strict no-web binding, default-only stability and no fallback.
- TASK-2: FR-2, FR-4, FR-6, NFR-1, ADR-002; after TASK-1 extend actual app-shipped preparation helper and profile initialization to existing image Hermes configurator. Preserve keyless setup/current context196608, fixed custom provider/API/key_env/chat-completions/discovery/local terminal. Native unknown provenance stays honest. Bounded host data-only YAML/known dotenv+managed layer checks protect native authority, with runtime-specific env redirect reservation and safe final cwd/env/PATH handoff. Tests packages/sandbox/src/__tests__/hermes-profile-guard.test.ts, packages/sandbox/src/__tests__/harness-prepare-runner.test.ts and apps/api/src/__tests__/e2b-asset-observer.test.ts cover A3/A6/A8, benign versus forbidden settings, corrupt config fallback refusal and quoted paths. No configurator/image/VM/egress mutation or full-directory freeze.
- TASK-3: FR-5, FR-6, FR-8, NFR-1, ADR-002; after TASK-2 add focused Hermes adapter and native source/prompt handling. Use bounded native ephemeral prompt injection, preserve supported recipe instruction text, stage selected profile skills/references once and guard actual project/external/plugin discovery with semantic-name union/1000-entry/path/link/size rules. Same native/source/instruction checks in preparation validation and fresh task. Deny leaf web/search toolsets and keep MCP unavailable; don't erase all native config with safe-mode. Tests packages/sandbox/src/__tests__/hermes-runtime-adapter.test.ts and packages/sandbox/src/__tests__/hermes-profile-guard.test.ts prove A5/A6/A7 with real canonical filesystem fixtures and no fake cache/source stamp.
- TASK-4: FR-2, FR-3, FR-7, NFR-1, ADR-002; after TASK-3 add native parser/manager dispatch, staged-only personal probe and actual final result/CLI0/artifact behavior. Optional actual IDs correlated, absent IDs explicitly unpaired; recovered tool failure distinct from terminal error. Preserve existing source redaction/deadline/cancel/late-create/known-ID cleanup. Tests packages/sandbox/src/__tests__/hermes-event-parser.test.ts, packages/sandbox/src/__tests__/hermes-runtime-adapter.test.ts and apps/api/src/__tests__/runtime-launch.test.ts cover A2/A3/A4/A8, nested encoded output, repeated/concurrent no-ID tools, missing/nonzero/error terminals, invalid/oversize streams, cancellation before dispatch and zero FM for guard refusal.
- TASK-5: FR-1, FR-5, FR-8, FR-9, NFR-2, ADR-002; after TASK-4 extend existing compact A UI settings/check/status/runtime-library/recipe/default/task picker, no new wizard. Register realDB tests in scripts/test-db.mjs. Tests apps/api/src/__tests__/hermes-runtime-db.test.ts, e2e/hermes-runtime.spec.ts and apps/web/src/components/runtime-settings-a.test.tsx cover A1/A2/A3/A5/A7/A8: own/foreign/internal purposes; failed check cannot reuse earlier PASS; stale/disable/recheck/credential generation; independent default/global override; source/recipe/reload/conflict/failure; cancel/cleanup. Use actual API routes, await mutation responses and readiness transitions, exact scoped product-alert selectors (not Next route-announcer), no seeded readiness or count assertion weakened to pass.
- TASK-6: FR-1, FR-2, FR-3, FR-4, FR-5, FR-6, FR-7, FR-8, FR-9, NFR-1, NFR-2, ADR-002; after TASK-5 exact-source local typecheck/build/API/realDB/sandbox/web/default and S3/Claude/Codex/OpenCode/S5a-MCP/Hermes explicit browser gates plus independent returned-code review. Root alone binds actual helper/operator descriptor and runs authorized native Hermes personal→selected source/recipe/private reference→exact download→meaningful cancellation/404, A1/A2/A3/A4/A5/A6/A7/A8. Do not assert all-four web or source release attestation. Global docs/evidence publication follows real acceptance, not this provisional plan.

## Reuse and names for later K1

Reuse SupportedRuntimeId/current descriptors, loadPreparationConfig, runtimeIdentityMatches/ownerRuntimeSetting/requirePersonalReady/authorizeRuntimeLaunch/startPersonalCheck/settlePersonalCheck, current preference/version/source mutation guards, preparationFingerprint/currentRecipe, TaskRepository/executeTask/SandboxManager, executionMaterialOf, stageSelectedSource, shellQuote/withinDeadline/helperDigest, current source archive/artifact ownership and existing compact UI state. Current provider web service remains Claude-specific; no Hermes provider-account row or web generation is introduced.

Candidate new modules: hermes-execution-contracts, hermes-runtime-adapter, hermes-event-parser, hermes-profile-guard. Candidate public names: ExecutionSnapshotV7Schema, HERMES_ADAPTER_VERSION, HERMES_PARSER_VERSION, hermesArgv, hermesCommandEnv, observeHermesExecutable, stageHermesSelectedSkill, inspectHermesInstructions, validateHermesProfile, guardHermesProfile, newHermesStreamState, parseHermesStreamJson. No names have been checked yet; no new table, command or public route. Check actual module/test/config basenames and exports against accepted published S4c before code. Any additional public helper needs the same final name gate.

## Constraints and deliberate unknowns

Literal vunknown/date plus observed build/files is accepted provenance representation; expected818c13 is not a live source assertion. Keep strict host/source/runtime authority without promising secrecy against owner-trusted activated native code. No blanket ban on benign profile content or dependency install. Native MCP optional package absence belongs later S5b, not an excuse to create a gateway/image now. The possible one root-authorized keyless source/import check is a proposal only; no new paid/native-success repetition needed for planning.

No product tests or native calls executed for this draft. Canonical temp roots and guest Linux stat mapping are mandatory fixture details; no /workspace on host or sudo. Reuse real provider/session test seams without invoking their actual credentials. Root must stop full docsrecord while selected source is changing; this drafting task touches only S4d planning files.

EXPECTED_CODE_TARGETS:
- packages/shared/src/hermes-execution-contracts.ts
- packages/shared/src/harness-contracts.ts
- packages/shared/src/execution-material.ts
- packages/shared/src/harness-preparation-contracts.ts
- packages/shared/src/types/sandbox.ts
- packages/shared/src/index.ts
- apps/api/src/services/runtime-registry.ts
- apps/api/src/services/runtime-configs.ts
- apps/api/src/services/runtime-admission.ts
- apps/api/src/services/harness-library.ts
- apps/api/src/services/harness-selection.ts
- apps/api/src/services/harness-validation.ts
- apps/api/src/services/harness-preparation-state.ts
- apps/api/src/services/e2b-asset-observer.ts
- apps/api/src/routes/personal-runtime.ts
- apps/api/src/routes/harness-library.ts
- apps/api/src/routes/harness-validation.ts
- apps/api/src/routes/tasks.ts
- apps/api/src/app.ts
- apps/api/src/__tests__/hermes-runtime-db.test.ts
- apps/api/src/__tests__/hermes-runtime-identity.test.ts
- apps/api/src/__tests__/runtime-launch.test.ts
- apps/api/src/__tests__/e2b-asset-observer.test.ts
- apps/api/src/__tests__/personal-runtime-boundary.test.ts
- apps/api/src/__tests__/harness-validation-db.test.ts
- packages/sandbox/src/hermes-runtime-adapter.ts
- packages/sandbox/src/hermes-event-parser.ts
- packages/sandbox/src/hermes-profile-guard.ts
- packages/sandbox/src/sandbox-manager.ts
- packages/sandbox/src/harness-preparation.ts
- packages/sandbox/src/harness-source-staging.ts
- packages/sandbox/src/claude-md-generator.ts
- packages/sandbox/src/index.ts
- packages/sandbox/assets/harness-prepare.py
- packages/sandbox/src/__tests__/hermes-runtime-adapter.test.ts
- packages/sandbox/src/__tests__/hermes-event-parser.test.ts
- packages/sandbox/src/__tests__/hermes-profile-guard.test.ts
- packages/sandbox/src/__tests__/fixtures/hermes-s4d-derived.json
- packages/sandbox/src/__tests__/execution-material.test.ts
- packages/sandbox/src/__tests__/harness-preparation.test.ts
- packages/sandbox/src/__tests__/harness-prepare-runner.test.ts
- packages/sandbox/src/__tests__/sandbox-manager.test.ts
- apps/web/src/components/personal-runtime-panel.tsx
- apps/web/src/components/runtime-settings-a.tsx
- apps/web/src/components/runtime-settings-a.test.tsx
- apps/web/src/components/harness-recipe-editor.tsx
- apps/web/src/components/task-execution-picker.tsx
- apps/web/src/components/task-create-dialog.tsx
- apps/web/src/app/(dashboard)/tasks/[id]/page.tsx
- apps/web/src/lib/api-client.ts
- apps/web/src/types/api.ts
- e2e/fixture-server.ts
- e2e/hermes-runtime.spec.ts
- playwright.hermes.config.ts
- scripts/test-db.mjs
- package.json
- .env.example
