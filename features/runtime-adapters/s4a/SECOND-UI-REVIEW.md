# S4a second UI / test review

Actual detached commit `afd6dad333302e65c16a4d0c1677c1a8ac8e59a5`, `/tmp/cloudru-manus-s4a-review`. **CHANGES REQUIRED: mandatory browser cleanup still fails by construction.** Production UI findings are largely corrected; residual fix-delta issues below are narrower. Static review only, no code/test/provider actions. Root owns execution counts and sibling API/runner reviews.

## God-object growth (BLOCKING)

No reviewed UI module crosses the project threshold. No new finding.

## Security violations (BLOCKING / HIGH)

Initial UI-S1 closed in the intended live command: `playwright.personal.config.ts` explicitly disables trace, video and screenshots. Dedicated live config requires an explicit local URL, FM key and local manusru_e2e cleanup DB URL. This removes retained-trace exposure for that gate. Root still must start/verify the isolated app matches that DB; a hostname/path check alone does not attest which DB an already-running server uses. No real-key test was executed here.

## Architectural concerns (HIGH / MEDIUM)

Initial UI-F1 closed at static review: PersonalRuntimePanel publishes every accepted read through onStateChange; RuntimeSettingsA receives that shared state and no longer fetches a competing personal copy in its library load. FM save/delete increments fmRevision; panel invalidates state and reloads without remounting the instruction editor. Existing cards can react to poll completion without an unrelated harness write.

**UI2-F1 — MEDIUM, fix-delta race remains in composer.** `apps/web/src/components/task-create-dialog.tsx:42–53,99–106`: refreshPersonal uses a request-generation guard, but handleSubmit independently fetches personalRuntime.list and writes setPersonal without incrementing/comparing that generation. A delayed visibility-triggered read can therefore overwrite a newer submission-time refusal: old ready GET starts; current submission GET observes disabled/stale and sets not-ready; old GET completes and re-enables the button. Backend authorization still refuses execution, so this is inconsistent/repeated-failure UI rather than an auth bypass. Route every personal-state write through one ordered read/invalidation mechanism and add the causal delayed-read/submission test.

Panel-specific late poll after disable is fixed with requestId invalidation; the test deliberately resolves the old promise after the disable mutation. Parent personal duplicate reads were removed. Do not reopen those closed findings merely because a related new composer path still bypasses the guard.

## Anti-pattern violations

No additional architectural concern. Current action-driven and pending-check polling are state reads, not paid provider retries.

## Type / contract issues

Initial UI-F3 closed for documented enum display: check/cleanup labels are Russian, with explicit unknown fallback. The API's semantic handling of cancellation/history remains sibling scope.

## Edge-case sweep

Initial UI-F4 closed: a null/error panel exposes a retry control outside the loaded-state branch; composer has independent personal-error/retry state and preserves draft through refresh. FM form's generation/dirty protections remain present. The new panel clears parent readiness before actions/refresh-token reload, so old ready controls do not stay active during the mutation.

No new application defect found in the inspected default/task-only gating or no-fallback flow beyond UI2-F1. Source/recipe editor dirty behavior was not rewritten by this delta.

## Test quality

**UI2-T1 — HIGH / blocks mandatory local and live gate: QA account deletion omits internal tasks.** `e2e/personal-runtime-flow.ts:20–34`: cleanupQaAccount reads all owned tasks, validates terminal/cleanup, deletes shares and harness validations, then calls db.user.delete. It never deletes the settled internal runtime-validation Task. The normal user task is deleted through its API in finally, but internal probe Task is deliberately hidden from those routes. `packages/db/prisma/schema.prisma:114` keeps Task.user without onDeleteCascade; user deletion is restricted while that internal task exists. Therefore the happy-path teardown fails its FK and retains QA user/FM settings. Delete only the verified terminal, cleanup-confirmed owned task IDs in the correct transactional order, letting task-owned check/artifact/event relations cascade or deleting their exact dependents explicitly. Retain unresolved resources and report safely. This is a direct relation/cleanup trace, not a test execution claim.

**UI2-T2 — MEDIUM: component fixture invents a cancelled→ready recovery.** `apps/web/src/components/personal-runtime-panel.test.tsx:82–106` has cancel set the same check failed with reason “Проверка отменена”, then mocked cleanup turns that same check succeeded/ready; the assertion expects a ready badge. Successful sandbox cleanup does not reverse cancelled probe execution into a successful provider check. Split this into cancellation remaining not-ready after cleanup, and a separate genuinely completed probe whose cleanup failure is repaired. The test currently verifies button wiring but its state transition should not be cited as domain/UI readiness proof.

Initial UI-T2 materially closed: shared browser flow uploads a SKILL source containing the only expected output directive, while task text is generic; it asserts exact Buffer equality, v4 snapshot and selected revision, plus completed/confirmed task and check states. The local fixture checks that source bytes were staged and referenced from Claude context before returning the synthetic artifact. This is causal application-route/source-staging evidence rather than unconditional success, while actual model consumption remains the separate paid root proof. Fixed fixture markers are acceptable for this controlled check and are not a substitute for live nonce evidence.

Initial UI-T3 largely closed: new panel tests cover initial failure/retry, Russian labels, unavailable runtime, late poll after disable and action authority; `runtime-settings-a-poll.test.tsx` renders the actual child/parent pair to verify pending→ready enables an **existing** default action, and fmRevision invalidation preserves unsaved text. Composer test verifies personal retry preserves draft. These are useful behavioral tests, not just copies of conditional expressions. They still need UI2-F1 coverage; UI2-T2's impossible state should be corrected. The FM-refresh integration test drives the fmRevision prop, while actual settings save/delete wiring was inspected separately; it does not itself simulate the whole FM page request lifecycle.

Local/paid separation now explicit: `test:e2e:personal:local` runs an isolated real API with injected fake E2B under ordinary browser configuration, while `test:e2e:personal` uses the external real-provider config with diagnostics off. No skipped case may be counted as passed. Local fake artifact production remains local route/UI proof, not live E2B/FM acceptance. The paid flow checks persisted cleanup state, not direct control404; root's separate live checklist retains independent sandbox confirmation.

## Process / done-ness gaps

Scoped closure requires the corrected local personal browser gate to complete including teardown, then the mandatory existing regression gates. No test counts are asserted by this reviewer. Real-provider execution remains root-authorized and must not run merely to debug the deterministic FK cleanup defect.

## Production safety

No provider or production action performed. Live traces are disabled and ownership-scoped cleanup intention is improved, but UI2-T1 must be fixed before declaring the mandatory gate clean. Existing QA cleanup must not be widened to unrelated users or a database reset.

## Suggestions only (LOW)

The panel remains compact and fits A's existing layout. The pending/terminal refresh behavior is clearer than snapshot1. No unsolicited visual redesign is needed; rendered mobile/focus verification is still a separate root browser/visual check.

## Open questions for the parent

None requiring new owner decisions. Root's injected local API versus paid live evidence distinction is now represented in scripts; confirm the chosen command/test counts accordingly.

## Skipped checks

No tests/builds/typecheck/browser/provider actions. No edits except this review artifact. Backend authority/settlement/identity and runner semantics are covered by sibling reviewers; schema/DTO reads here only traced actual UI and teardown consumers. No acceptance claim for the unexecuted live flow.
