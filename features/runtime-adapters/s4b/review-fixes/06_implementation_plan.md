# S4b returned-code review repairs
Inputs read: 01_requirements.md; 03_adr; parent ../../s4b/05_architecture.md; parent INITIAL-API-DB-REVIEW.md, INITIAL-UI-REVIEW.md, INITIAL-RUNNER-REVIEW.md; initial actual snapshote0877ce8-8656-58af-81e8-e313916c80a5 over484801c and root suite results; repair applies to newer round2 snapshot1b34d3c1 in /tmp/cloudru-manus-s4b-round2-review, whose delta reviews preserve already-corrected behavior. Tier L. This is root's corrective brief gate; service may already be doing internal round2, so reconcile its returned diff instead of duplicating or reverting fixes.

- TASK-1: FR-1, NFR-1, ADR-001. Correct library preparation projections by owned runtime+harness, retaining unresolved old-fingerprint operation for cleanup separately from eligibility. Protect default native source on recipe removal and initialize missing Claude default without copying Codex global projection. Add Codex-first account, current/stale two-runtime validation summaries, removal/null/default and cross-runtime recipe/owner/check negative DB cases. Existing runtime/default generation/CAS invariants remain.
- TASK-2: FR-2, FR-5, NFR-1, ADR-001. Fix shared A controls, not copied forms: use one compact local runtime-context selector above the library; existing default/use-in-task/recipe actions apply to that runtime, with global switch separate, not multiplied button groups on every card; refresh runtime settings after default writes; independent Claude/Codex default and explicit global-switch actions; explicit runtime/revision links; recipe runtime/history/job fences and late response guards; consistent compatibility; readiness-fetch error invalidates options without losing drafts. Extend e2e/codex-runtime.spec.ts for first default→global switch, explicit source-card pair, recipe check→task, reload/history switch, failure/cancel/recovery. Update e2e/runtime-harness-import.spec.ts expected option value to claude:revision while still asserting exact chosen revision and defaults. No first/nth/skip/retry workaround.
- TASK-3: FR-3, FR-5, NFR-1, ADR-001. Correct Codex selected native-root staging so validation and fresh task support the admitted setup consistently. Safely reuse harmless nonsymlink parent; reject unexpected inactive roots. Behavioral adapter/staging/validation tests must actually model directory existence/ownership rather than return success for all mkdir. Keep profile/provider guard and keyless/native handoff intact. RUN5: observeCodexExecutable must inspect the same selected executable under final post-login literal env restoration and actual handoff cwd; passing handoff.env only via SDK opts is insufficient because login Bash rewrites PATH. Reuse the final launcher quoting/context mechanism in existing codex-runtime-adapter/manager, no new module. Add a faithful login-Bash fixture that resets PATH and distinguishes a custom wrapper/cwd from the image default; observer and final invocation must agree. Reference accepted S3 PATH-HANDOFF-DIAGNOSIS, without new paid probe. Use runtime-appropriate managed probe wording without replacing fixed staged script/exact48-byte/no-preseed checks.
- TASK-4: FR-4, FR-5, NFR-1, ADR-001. Bound actual SDK chunk buffers before concatenation/retention; explicit error/bounded discard semantics, stderr too, preserving split Unicode and valid parser outcomes/cleanup. Add multi-chunk unterminated oversize tests in manager plus parser boundaries. Normalize only smol-toml1.9.1 resolved tarball to root-verified https://registry.npmjs.org/smol-toml/-/smol-toml-1.9.1.tgz retaining existing exact integrity (root verified BSD-3-Clause/version/integrity); no broad lock regeneration or private registry credential addition. Root verifies clean install/build.
- TASK-5: FR-1, FR-2, FR-3, FR-4, FR-5, NFR-1, ADR-001. Independent actual returned-diff review, final typecheck/API/DB/sandbox/web/build, full default browser and explicit S3/S4a/Codex gates. Preserve internal Promise.all races and shared DB-file serialization. Root's previous typecheck/API268/DB46/sandbox154/web15/build plus explicit browser passes are historical initial-snapshot results; default browser failure remains open until repaired exact selector passes. No live readiness from mocks; root scoped native Codex acceptance follows code/local gates.

Sequence TASK-1→2→3→4→5, with fixes already made by internal Autopilot validation reviewed as deltas. No new exports/modules required; refresh names/targets if implementation introduces them. Returned actual-source K1 census includes untracked files and is explicitly post-code inventory, not rewriting the parent's pre-code receipt. Focused confirmation tests are existing planned files. The UI/helper/runtime source may be refactored within those targets to avoid duplicated predicates, without new platform abstractions.

EXPECTED_CODE_TARGETS:
- apps/api/src/services/harness-library.ts
- apps/api/src/services/runtime-admission.ts
- apps/api/src/services/harness-validation.ts
- apps/api/src/services/harness-import.ts
- apps/api/src/services/harness-selection.ts
- apps/api/src/routes/personal-runtime.ts
- apps/api/src/routes/harness-library.ts
- apps/api/src/__tests__/codex-runtime-db.test.ts
- apps/api/src/__tests__/codex-runtime-config.test.ts
- apps/web/src/components/runtime-settings-a.tsx
- apps/web/src/components/personal-runtime-panel.tsx
- apps/web/src/components/task-create-dialog.tsx
- apps/web/src/components/task-execution-picker.tsx
- apps/web/src/components/harness-recipe-editor.tsx
- apps/web/src/lib/api-client.ts
- apps/web/src/types/api.ts
- apps/web/src/components/runtime-settings-a.test.tsx
- packages/sandbox/src/codex-runtime-adapter.ts
- packages/sandbox/src/sandbox-manager.ts
- packages/sandbox/src/codex-event-parser.ts
- packages/sandbox/src/harness-source-staging.ts
- packages/sandbox/src/__tests__/codex-runtime-adapter.test.ts
- packages/sandbox/src/__tests__/codex-event-parser.test.ts
- packages/sandbox/src/__tests__/sandbox-manager.test.ts
- e2e/codex-runtime.spec.ts
- e2e/runtime-harness-import.spec.ts
- e2e/fixture-server.ts
- package-lock.json

## Round2 binding amendment
Current corrective source is1b34d3c1 over484801c. UI3 explicit runtime/revision links are already fixed in round2 and must be preserved; do not reimplement or revert them. API B1 runtime filtering is partly fixed but unresolved old-revision operations still need visibility. Relocated Codex recipe panel is present, not missing, but dirty-draft safety remains a required repair. Other open review findings and added RUN5 retain the same existing target list. Prior returned-source K1 receipt remains explicitly e087 history; this amendment adds no new export/module and does not claim a fresh round2 census. Installed K2 below verifies amended plan completeness only.
