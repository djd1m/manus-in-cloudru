# S4b returned commit UI review

Actual commit `40bc1db85b7402d131f49d2b4b3d74c275d136ea` in `/tmp/cloudru-manus-s4b-final-review`, compared with round2 and initial UI1–7/approved repair plan. **CHANGES REQUIRED for two residual state-fencing defects.** The compact-A correction and most original findings are closed. Static review only; no tests, browser, DB, provider, source or operational changes by this reviewer.

## God-object growth (BLOCKING)

No scoped growth violation.

## Security violations (BLOCKING / HIGH)

No new authorization bypass demonstrated. Backend checks remain authoritative; the remaining readiness defect concerns contradictory UI, not permission to execute unchecked work.

## Architectural concerns (HIGH / MEDIUM)

**UI-FINAL-1 — HIGH: default-refresh fix reintroduces a competing unfenced readiness writer.** `apps/web/src/components/runtime-settings-a.tsx:26–34` again calls personalRuntime.list inside parent load and assigns personal/codexPersonal without request invalidation. The child PersonalRuntimePanel separately publishes fenced state. Concrete ordering: initial parent load has already read ready, but waits on a slow harness-list response; child loads ready, user disables Codex, child publishes null then disabled; the older parent's delayed Promise.allSettled finishes and sets codexPersonal back to ready. Card/default/global actions can now be enabled while the personal panel says disabled. The same path can overwrite post-FM-edit invalidation or a newer default read. A generation guard confined to the child cannot protect parent writes. Route parent refresh and child state changes through one ordered owner/invalidation mechanism, retaining the corrected default refresh. Add the actual held-parent-load→disable/new-state→late-parent-result case; current tests resolve all parent reads immediately.

## Anti-pattern violations

The single runtime-context selector is the appropriate approved pattern; no new UI framework/state platform is required to fix the race. Keep the correction within existing shared controls.

## Type / contract issues

**UI-FINAL-2 — MEDIUM: cached recipe job permanently overrides a newer authoritative validation ID.** `harness-recipe-editor.tsx:19–21,30–51` stores one job per runtime and always selects `job?.id ?? validationId`. After jobA has been loaded, another tab starts jobB for the same runtime/harness. A library refresh correctly supplies validationIdB, but the effect polls A again because cached A wins; its terminal status is shown and cancel/retry controls never target active/unresolved B. Runtime map separation fixes the original Claude/Codex crossover but not runtime+job authority. Reconcile cache with a new authoritative ID/revision and reject late old-job responses while preserving dirty text; distinguish a locally admitted new job from a stale server projection so a transient old prop cannot replace it. Add same-runtime A→B prop replacement with a held A response and verify displayed/cancelled IDB.

## Edge-case sweep / original finding closure

- UI1 first Codex default now refreshes personal defaults and reveals explicit global switching; direct regression covers it. UI-FINAL-1 is the new race introduced by that refresh, not a request to revert it.
- UI2 symmetric selected-runtime default actions use makeGlobalfalse; global switch is separate. Both runtime defaults protect deletion/recipe editing. One local selector replaces multiplying per-card buttons.
- UI3 explicit runtime+revision source links preserved; composer checks that same pair with shared eligibility, not global-runtime reassignment.
- UI4 runtime-specific validation IDs/caches and labelled common editor replace duplicated Codex controls. Dirty recipe state survives runtime changes and disables both runtimes' validation controls. UI-FINAL-2 remains the narrower same-runtime job update issue.
- UI5 shared harnessEligibleForRuntime is used by settings actions, picker and link intake; preparation_required/no-recipe remains ineligible.
- UI6 failed personal read clears personalStates as well as selected readiness; stale ready options no longer repopulate selection after error.
- UI7 coverage expanded as detailed below; no extra wizard or broad redesign added.

## Test quality

New component tests exercise first independent Codex default→global switch→independent Claude default without changing global, explicit links, stale-inventory removal, and actual common editor dirty/runtime-history transitions. These are useful causal assertions. They do not hold parent load across newer readiness changes or replace a cached job with a newer same-runtime validation ID; add the two focused regressions above.

Expanded `e2e/codex-runtime.spec.ts` is API-backed with an injected sandbox, not fake-ready route interception. It covers personal Codex, manual/source paths, exact artifacts, per-runtime/global defaults, recipe validation/task material, reload history, rejection, CLI failure, cancellation, no Claude fallback and owned teardown. Some recipe/default/failure/cancel actions intentionally use authenticated API requests rather than UI clicks; report them as API-backed coverage, not all-click UX acceptance. The fixture synthesizes native execution/artifacts from verified staged material/phase inputs and controlled wait/failure modes. It does not prove actual Codex discovery, shell/gateway/native configuration behavior or provider success; root live gates remain separate.

## Process / done-ness gaps

Root is executing suites; no counts or PASS outcomes assigned here. Sibling API review is GO; runner's remaining stderr-ingestion bound and workspace-fixture portability issues remain independent and are not cleared by this UI review. Review actual follow-up diff rather than repeating closed findings.

## Production safety

No credential/provider/operational action taken. Do not mark full S4b accepted before these fixes, runner follow-up, final required suites and scoped live proof. Current S4a deployment untouched.

## Suggestions only (LOW)

Compact context and explicit labels now match the approved A direction. No additional visual scope requested.

## Skipped checks

No test/build/typecheck/browser/DB/provider execution and no source edits. Backend authority, profile/parser/lifecycle internals remain sibling scope. Only this main-repository review artifact was written.

## Follow-up e3250d5 — scoped fix-delta review

Actual commit `e3250d5ee418c4e711fe3d7b2aebbbbda67b6f7a`, eight-file delta from40bc1db. **CHANGES REQUIRED for one new save-path state regression; the two reported counterexamples themselves are corrected.** No tests/DB/browser/provider/ops/source edits performed.

- UI-FINAL-1 closed: parent load no longer writes personal readiness. Default mutation requests a panel refresh via a combined fmRevision/personalRefresh token; the panel's request fence remains authoritative. Parent library/runtime loads now carry their own generation guard. New test deliberately holds an older parent load across disable and confirms it cannot restore default-action readiness or erase draft text.
- UI-FINAL-2 A→B counterexample closed: per-runtime target IDs accept a new authoritative ID, ignore seen older IDs, and fence poll/cancel/cleanup callbacks by target+returned ID. New test holds A, supplies B, resolves A late, then supplies stale A again and verifies cancellation still targets B while draft remains. This is a causal regression, not just an assertion on the cache implementation.

**UI-FINAL-3 — MEDIUM, new in the fix: saving a recipe loses its still-active authoritative job.** `apps/web/src/components/harness-recipe-editor.tsx`, new target/seen logic around19–31 and save around63–67: save clears jobs and targets but leaves seen unchanged. Concrete sequence: nondefault recipe has running or cleanup-pending jobA already observed; user edits/saves recipe (supported by API saveRecipe, which does not forbid this). API deliberately keeps jobA in the runtime's active/unresolved summary even though its fingerprint is now old. After successful save, validationId remainsA, seen containsA, targets is empty; target therefore becomes undefined and status/cancel/retry controls disappear. The validationId effect does not run again because runtimeId/validationId did not change. A new preparation is still blocked by A's shared resource slot, yet this mounted editor has lost recovery controls until page reload.

Reconcile job/target/seen state on save with the authoritative active/unresolved operation rather than discarding its handle. Clearing seen alone is insufficient if the same-prop effect never reruns. Add a causal test for save while jobA is running or cleanup-unresolved, server returns unchanged validationIdA for new revision, and the editor retains the correct status/cancel or retry action without reviving old eligibility. This stays within the already approved runtime+job recovery contract, not new scope.

The Codex E2E correction now distinguishes legitimate manual/passive recipe removal200 from preparation-required ZIP default removal409. It retains the original recipe task/material/artifact proof before removal, creates a real classified nonpassive ZIP for the protected-default case, validates it through authenticated API routes, asserts409, then restores the prior default. This corrects the fixture expectation rather than weakening the domain guard or skipping the flow. It remains injected-sandbox API/browser evidence, not native execution.

Runner stderr framing and workspace-fixture portability changes in this same commit belong to the sibling runner reviewer. No execution results are inferred here; root's final gates remain separate.

## Final narrow UI fix — 0ef2a711

Actual commit `0ef2a711b42c18b940ac49ae8b4b8e6dea0e84b4`, two-file delta frome3250d5. **Scoped static GO: UI-FINAL-3 closed; no new blocker found in this narrow delta.** Previous findings/history above remain retained. No tests/provider/operational actions or source edits by this reviewer.

The successful save path no longer clears jobs/targets and strand an unchanged authoritative validationId. It marks the currently tracked checks as belonging to the prior recipe. Running checks and terminal checks with pending/failed/unknown cleanup remain visible/actionable; once settled with cleanup complete, their old-recipe result is hidden rather than presented as validation of new commands. Existing per-runtime targets/seen-ID logic, A→B late-response fences and action ID checks are unchanged.

Three added causal tests cover: running jobA remains cancellable after saving revisionr2 with the same validationIdA; failed cleanup remains retryable after save and its settled old result disappears; confirmed old PASS is not shown as validation of newly saved commands. They also check the saved draft and correct cancellation/cleanup target. This directly exercises the reported failure and the “do not revive old readiness” boundary rather than merely checking implementation data structures.

Parent readiness/default refresh fixes, compact runtime context, shared eligibility and explicit links remain as reviewed in e325. The API-backed Codex passive/manual removal200 versus nonpassive default409 distinction is unaffected. Root's rerun of typecheck/web/browser/build gates and sibling runner closure remain separate evidence; this GO does not assert those results or native/provider acceptance.
