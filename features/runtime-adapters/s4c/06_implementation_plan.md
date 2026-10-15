# S4c concrete plan — OpenCode1.18.35

Inputs read: 01_requirements.md; PINNED-SOURCE-NOTES.md; PROVISIONAL-BRIEF.md; AUTOPILOT.md; inherited03_adr/002-inherit-shared-runtime-lifecycle.md and parent ADR-002; 05_architecture.md; actual integrated S5a4af6 source. Root's accepted output budget32000 is service policy, context196608 shared metadata. Root source-publication binding and independent concrete review remain before dispatch; evidence/ captures actual source/name/K2 gate, not native acceptance.

Tier XL: shared contracts/API authority/native runner/helper/UI/test surfaces, >30 targets. No new architecture decision, DB model or duplicated lifecycle. One Autopilot Sol coding task; Astra independent review; root operator/local/live acceptance. Existing S5a implementation is reused, OpenCode web remains future S5b.

## Task DAG

- TASK-1: FR-1, FR-3, FR-4, FR-8, NFR-1, ADR-002; extend fixed runtime descriptor/config and schemaV6 neutral material/current authority/output budget. Extend source/default/recipe/delete/history gates by actual runtime, lazy settings disabled/unchecked, old snapshots readable, no fallback. Bind OpenCode runtime+adapter+context/output in preparation identity without unnecessarily rewriting old runtime fingerprint rules. Tests apps/api/src/__tests__/opencode-runtime-db.test.ts and packages/sandbox/src/__tests__/execution-material.test.ts prove A1/A2/A7/A8, current/old generation and independent defaults, source replacement, null eligibility and historical decoding.
- TASK-2: FR-2, FR-4, FR-6, FR-9, NFR-1, ADR-002; after TASK-1 extend actual app-shipped helper/runPreparation/asset observer to explicit OpenCode. Initialize existing configurator keylessly, augment controlled profile context196608/output32000 and supported shell/permissions, retain fixed bundled provider. Host bounded JSONC guard checks active native config/authority and recipe handoff; protect OPENCODE/XDG redirect channels for this runtime without universal post-start secrecy. Same executable observation context as final launch. No VM/image/provider npm install. Tests packages/sandbox/src/__tests__/opencode-profile-guard.test.ts, packages/sandbox/src/__tests__/harness-prepare-runner.test.ts and apps/api/src/__tests__/e2b-asset-observer.test.ts prove A3/A6/A8; unsafe overrides fail beforeFM and benign cwd/env/PATH/native content survives. Cold bootstrap unknown follows bounded root-only proposal, not invented cache state.
- TASK-3: FR-5, FR-6, FR-7, NFR-1, ADR-002; after TASK-2 implement focused adapter/source staging and parser from actual native envelopes. Shared native union check once in validation and fresh task, one root/multiple admitted skills/reference bytes, bounded1000combined entries/collisions/path safety. Model/context/output and native web-deny guard precede credentialed CLI. Parser distinguishes recovered tool exit17/intermediate finish/stop/fatal and retains real callID. Tests packages/sandbox/src/__tests__/opencode-runtime-adapter.test.ts and packages/sandbox/src/__tests__/opencode-event-parser.test.ts prove A4/A5/A6/A7 with derived labelled JSON fixtures, split/oversize/stdout+stderr frames, actual filesystem and faithful Node-spawn-after-SDK-login context. No arbitrary exactly-one-call gate.
- TASK-4: FR-1, FR-2, FR-3, FR-5, FR-7, NFR-1, ADR-002; after TASK-3 wire actual SandboxManager internal check and user task through same owner/preparation/source/deadline/cleanup/terminal/artifact lifecycle. Existing staged-only probe script, no preseed. Reuse neutral material; explicit runtime dispatch, never v6 falls throughClaude or passesS5webhost. Tests apps/api/src/__tests__/opencode-runtime-db.test.ts, packages/sandbox/src/__tests__/opencode-runtime-adapter.test.ts and apps/api/src/__tests__/runtime-launch.test.ts prove A1/A2/A3/A4/A8 including cancel-before-dispatch/latecreate/cleanup failure and correct zeroFM refusal boundaries.
- TASK-5: FR-1, FR-5, FR-8, NFR-2, ADR-002; after TASK-4 add OpenCode to existing compact settings/library context, check/default/task picker and precise missing/disabled/stale/error recovery. Preserve Claude/Codex independent states and web projection; no new wizard or multiplied card actions. Tests e2e/opencode-runtime.spec.ts and apps/web/src/components/runtime-settings-a.test.tsx prove A1/A5/A7/A8 with actual API fixture routes: check→default/override→passive/native recipe→download→reload/conflict/failure/cancel, no fabricated ready rows or omitted root bindings.
- TASK-6: FR-1, FR-2, FR-3, FR-4, FR-5, FR-6, FR-7, FR-8, FR-9, NFR-1, NFR-2, ADR-002; after TASK-5 exact-head typecheck/build/API/DB/sandbox/web and default/S3/Claude/Codex/S5a/MCP+OpenCode explicit browser gates, independent code review, root final current asset/helper binding and bounded native personal/source-recipe task/exact download/cancel/404 acceptance. A1/A2/A3/A4/A5/A6/A7/A8. S5a trusted-localhost SDK limitation remains; no new web/provider claim forOpenCode. Preserve failed receipts; only root records tested OpenSpec/manifest/docs/evidence afterward. No model/provider/VM calls from coder without separate root instruction.

## Names and concrete constraints

New public names for K1: ExecutionSnapshotV6Schema, OPENCODE_ADAPTER_VERSION, OPENCODE_PARSER_VERSION, OPENCODE_OUTPUT_TOKEN_BUDGET, opencodeArgv, opencodeCommandEnv, observeOpenCodeExecutable, stageOpenCodeSelectedSkill, guardOpenCodeSkillRoots, validateOpenCodeProfile, guardOpenCodeProfile, newOpenCodeStreamState, parseOpenCodeStreamJson. New modules: opencode-execution-contracts, opencode-runtime-adapter, opencode-event-parser, opencode-profile-guard. Test/config basenames checked too. No new command, table, generic runtime abstraction or service. New coder public names require renewed K1.

Reuse runtimeIdentityMatches/requirePersonalReady/authorizeRuntimeLaunch/startPersonalCheck/settlePersonalCheck, current preference/version/owner locks, preparationFingerprint/currentRecipe, TaskRepository/executeTask/SandboxManager, executionMaterialOf, stageSelectedSource, bounded deadline/helper/cleanup, current source archive and artifact ownership. Output budget32000 and protected config/adapter revision are immutable authority, not user-setting or guessed model maximum. App-shipped profile augmentation must not write accepted image files. Actual native configuration guard rejects unsupported active authority while leaving arbitrary owner-authored startup executable commands within accepted trust.

No hidden source changes during root S5 docsrecord. This plan edits only newS4c planning files; coder starts after published S5a accepted head. Missing installed/cache fact is a specific keyless prerequisite proposal, not permission to install packages/change egress. No claiming personal-ready from historical probe or a mock. Preserve byte-identical existing behavior outside this runtime except unavoidable shared helper digest changes which root explicitly refreshes/rechecks.

EXPECTED_CODE_TARGETS:
- packages/shared/src/opencode-execution-contracts.ts
- packages/shared/src/model-metadata.ts
- packages/shared/src/execution-material.ts
- packages/shared/src/harness-contracts.ts
- packages/shared/src/harness-preparation-contracts.ts
- packages/shared/src/types/sandbox.ts
- packages/shared/src/index.ts
- apps/api/src/services/runtime-registry.ts
- apps/api/src/services/runtime-configs.ts
- apps/api/src/services/runtime-admission.ts
- apps/api/src/services/harness-library.ts
- apps/api/src/services/harness-validation.ts
- apps/api/src/services/harness-preparation-state.ts
- apps/api/src/services/e2b-asset-observer.ts
- apps/api/src/routes/personal-runtime.ts
- apps/api/src/routes/harness-library.ts
- apps/api/src/routes/harness-validation.ts
- apps/api/src/routes/tasks.ts
- apps/api/src/app.ts
- apps/api/src/__tests__/opencode-runtime-db.test.ts
- apps/api/src/__tests__/runtime-launch.test.ts
- apps/api/src/__tests__/e2b-asset-observer.test.ts
- apps/api/src/__tests__/personal-runtime-boundary.test.ts
- apps/api/src/__tests__/harness-validation-db.test.ts
- packages/sandbox/src/opencode-runtime-adapter.ts
- packages/sandbox/src/opencode-event-parser.ts
- packages/sandbox/src/opencode-profile-guard.ts
- packages/sandbox/src/sandbox-manager.ts
- packages/sandbox/src/harness-preparation.ts
- packages/sandbox/src/harness-source-staging.ts
- packages/sandbox/src/claude-md-generator.ts
- packages/sandbox/src/index.ts
- packages/sandbox/assets/harness-prepare.py
- packages/sandbox/src/__tests__/opencode-runtime-adapter.test.ts
- packages/sandbox/src/__tests__/opencode-event-parser.test.ts
- packages/sandbox/src/__tests__/opencode-profile-guard.test.ts
- packages/sandbox/src/__tests__/fixtures/opencode-s4c-derived.json
- packages/sandbox/src/__tests__/execution-material.test.ts
- packages/sandbox/src/__tests__/harness-preparation.test.ts
- packages/sandbox/src/__tests__/harness-prepare-runner.test.ts
- packages/sandbox/src/__tests__/sandbox-manager.test.ts
- packages/sandbox/package.json
- package-lock.json
- apps/web/src/components/personal-runtime-panel.tsx
- apps/web/src/components/runtime-settings-a.tsx
- apps/web/src/components/runtime-settings-a.test.tsx
- apps/web/src/components/harness-recipe-editor.tsx
- apps/web/src/components/task-execution-picker.tsx
- apps/web/src/components/task-create-dialog.tsx
- apps/web/src/types/api.ts
- e2e/fixture-server.ts
- e2e/opencode-runtime.spec.ts
- playwright.opencode.config.ts
- scripts/test-db.mjs
- package.json
- .env.example
