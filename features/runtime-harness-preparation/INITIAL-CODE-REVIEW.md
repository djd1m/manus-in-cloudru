# Independent initial S3 code review — API/domain/lifecycle/UI

Reviewed snapshot `05153934` applied with tracked/untracked additions in `/tmp/cloudru-manus-s3-review` (44-file return), against gated runtime-harness-preparation contracts. **NO-GO for acceptance.** Static source review only: no tests, services or product edits. A separate reviewer covers helper/runner/asset/deadline implementation; its findings are not duplicated here.

## God-object growth (BLOCKING)

No new ≥700-line module found in this slice.

## Security violations (BLOCKING / HIGH)

**R1 / HIGH — Accepted validation cancellation can become successful eligibility.** `apps/api/src/services/harness-validation.ts:75–103,185–187`: resultStatus reads cancellation/deadline, then finish performs a separate update checking only nonterminal status. Schedule: runner reads no cancel, cancel persists cancelRequestedAt, runner writes succeeded, cleanup confirms. Selection then accepts this cancelled validation as a successful fingerprint. Cancel also reads status and writes without a CAS, so it can add cancellation to an already completed result. Serialize cancellation/terminal transition with a conditional update/transaction that includes cancel/deadline state and defines the winner. Add a deterministic real-DB cancel-vs-success race; existing late-create test does not cover it.

No new cross-owner route bypass found: new endpoints authenticate, validation lookup binds user, source validation checks ownership and recipe writes reuse owner lock plus expected name/revision.

## Architectural concerns (HIGH / MEDIUM)

**R2 / HIGH — Startup recovery can strand old queued tasks and interrupt new current-process work.** `apps/api/src/app.ts:95–96` launches recovery without awaiting readiness; `services/task-repository.ts:131–169` stamps ownerProcessId only at lifecyclePending and scans creating/executing tasks plus pending/failed cleanup. A crash after task insertion but before setImmediate leaves status pending forever: omitted from recovery, not interruptible/deletable. Conversely startup scan may include a new current-process task while it loads its source/observes the asset before lifecyclePending; its process ID is still null, so recovery marks it interrupted. Claim current execution ownership when admitted and distinguish old work in the recovery query, or complete startup recovery before admission; include pending and unresolved terminal states deliberately. Preserve no-replay semantics. Test both windows and terminal known-ID/unknown-cleanup recovery (unknown is currently absent from both task and validation recovery selectors).

**R3 / MEDIUM — Eligibility differs between list/UI and execution after 100 newer validations.** `services/harness-library.ts:34–45` loads only the latest 100 validations across the entire owner, then searches that truncated set for each harness fingerprint. Default/task admission queries the full table. An unchanged previously checked harness disappears from selectable UI merely because other checks were added, although server admission still accepts it. Query matching eligible fingerprints/required latest operation summaries directly; do not make unrelated history count an undocumented expiry policy. Test a preserved check beyond the list window.

## Anti-pattern violations

**R4 / MEDIUM — Log bound/cursor is measured in characters and permits stale writes.** `services/harness-validation.ts:96–99` truncates to 131072 JavaScript characters and replaces the entire log/cursor without a monotonic guard. A 131072-character Cyrillic/CJK log exceeds the required 256KiB JSON-byte budget; concurrent progress/final append completion can regress cursor/overwrite final exit state. The polling producer in `packages/sandbox/src/harness-preparation.ts:31–39` launches async progress updates without awaiting/coalescing them. Bound encoded bytes including overhead and serialize/coalesce progress/final writes, preserving truncation truth and monotonic cursor. Test multibyte output and delayed progress completing after terminal append.

## Type / contract issues

**R5 / HIGH — UI validates a saved recipe while displaying an unsaved different recipe.** `apps/web/src/components/harness-recipe-editor.tsx:18,30–42,54–56` leaves validation enabled after draft edits, sends the old revisionId without saving draft, then onChanged reload resets the draft to server recipe. The user edits command A to B, presses “Проверить в новой среде”, executes A and sees its result while B is discarded. Unrelated library refreshes can also erase the draft because recipe object identity resets state. Pin draft revision/name and dirty state; require explicit save or a clearly defined save-and-check action; preserve conflict drafts. Do not trim/rewrite ordered user shell fragments silently when persisting. Browser-test edit→validate and concurrent refresh/conflict.

## Edge-case sweep

**R6 / MEDIUM — Successful validation never refreshes parent eligibility.** `harness-recipe-editor.tsx:19–29` polling updates only job state; parent library reload happens only at admission/save. After a real succeeded+cleanup-confirmed result, RuntimeSettingsA still holds eligible=false, keeping default/use buttons disabled until full page reload. Cleanup retry similarly updates only job. Refresh bounded parent eligibility on relevant terminal/cleanup transition without resetting dirty drafts or polling forever after resolved terminal cleanup. Add a real UI check→eligible→use/default path.

**R7 / MEDIUM — Task detail claims preparation reran even when it never started or failed.** `apps/web/src/app/(dashboard)/tasks/[id]/page.tsx:114` renders “проверены ... и повторены в этой задаче” solely from snapshot schemaVersion3. Pending tasks and asset-mismatch/preparation-failure tasks receive that statement too. Render prior validation separately from actual preparationState; claim rerun/success only from observed task state. Existing separate status paragraph does not make the affirmative sentence true.

## Test quality

**R8 / HIGH — Contract-critical lifecycle and integration paths lack meaningful coverage.** The new DB suite has four tests: ownership/overlay, manually inserted cleanup failure, late-create cancellation and deletion guard. It lacks cancel-success CAS, startup/current-job exclusion/old-pending recovery, source replacement invalidation/task handoff, terminal cleanup restart, and final API registration/real request path. `e2e/harness-preparation.spec.ts` intercepts all API requests and invents validation transitions, so it cannot detect R1/R2 or demonstrate actual check→eligibility; it is a UI fixture, not acceptance of the new service. Add focused real-DB/service race tests and API-backed browser integration using injected E2B only, alongside regressions for R3–R7. Root still owns actual network/CLI acceptance.

## Process / done-ness gaps

This is an initial snapshot while Autopilot validation continues; no claim that the author declared final acceptance is made. Shared lifecycle was implemented separately in validation service and sandbox manager rather than the planned shared operation; the observed cancellation/recovery/deadline defects must be fixed consistently in both consumers. Do not add a new queue/service to fix them.

## Production safety

Migration explicitly distinguishes legacy lifecycleVersion1 from new version2, preserving old unknown cleanup rather than claiming it confirmed. New pending/unknown outcomes need the recovery corrections above before deployment. Root's active-task activation preflight remains mandatory. Operator-observed asset identity/trusted native code are accepted boundaries; this report does not demand image attestation or post-start FM secrecy.

## Suggestions only (LOW)

None.

## Open questions for parent

Syntax-only currently runs API-host `bash -n` with a minimal nonsecret environment, while a separate guest runSyntaxCheck function is unused. It does not execute recipe commands, so this is not reported as host-code execution. Final documentation must explicitly choose host syntax checking versus the draft's keyless-environment check and acknowledge potential host/guest Bash version differences.

## Skipped checks

No tests/lint/typecheck/browser/live execution. Helper/Bash semantics, protected environment, asset observer/deadline/interrupt and late task-create implementation are assigned to the separate reviewer. No S1/S2 current evidence/manifest changed. All findings name source-observable scenarios; root must combine this report with the runner review and final validator results.

## Additional deployment / validator findings before return

**R9 / HIGH — Syntax check depends on Bash absent from the production API image.** `services/harness-validation.ts:16–26` spawns host `bash -n`; repository Dockerfile uses `node:22-alpine` and installs no Bash. That deployed API image normally provides BusyBox sh, so syntax checking fails with ENOENT even though it works on the developer's Mac. This resolves the open question above into a concrete deployment defect. Reuse the planned bounded guest syntax path, or deliberately package/document a host Bash dependency and its version semantics; do not claim local syntax tests establish the current image path.

Root's initial validator observations (not rerun by reviewer): typecheck/API+web builds passed; five API suites fail because new `routes/tasks.ts:11` imports strict global config at module load, requiring FM_ENCRYPTION_KEY where route-test dependency injection previously needed no environment. **R10 / MEDIUM — Keep route dependency injection intact:** pass the existing configured task timeout as a typed TaskRouteDeps value from app construction rather than importing/seeding production secrets in otherwise isolated route suites. Root also found an S2 DB assertion counting all harnessRevision rows races with new concurrent S3 fixtures; scope the assertion to its test owner/harness. Two runner tests fail Mac `/tmp` versus `/private/tmp` canonicalization; runner reviewer/root owns the portability fix. These validator failures remain outstanding for Autopilot, not product changes made by reviewer.
