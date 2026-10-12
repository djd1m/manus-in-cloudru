# S4a initial UI / flow / test review

Snapshot `7b781bac-19da-527f-a8ee-fea5339c6e06`, applied uncommitted in `/tmp/cloudru-manus-s4a-review` over admitted259483e. **CHANGES REQUIRED for this scoped UI/test review.** Static inspection only: no tests, build, provider/credential actions or app edits. Applied code-critic review discipline and frontend-design usability principles within the existing Cloud.ru/Manus A design; no redesign requested. Backend authority/runner correctness belongs to sibling reviewers.

## God-object growth (BLOCKING)

No growth violation found in reviewed UI modules: new panel48lines, runtime settings97, composer124. This is not a verdict on backend modules outside scope.

## Security violations (BLOCKING / HIGH)

**UI-S1 — BLOCKING before executing the live gate: retained traces contain the real FM secret.** `playwright.personal.config.ts:12` enables `trace: retain-on-failure`, while `e2e/personal-runtime.spec.ts:8–19` obtains an actual FM key and enters it into the browser/PUT request. Failure traces retain action arguments/network request data; password masking in the page does not sanitize those channels. The mandatory live test can persist the provider credential precisely when it fails. Disable trace/video/screenshots and other raw credential-bearing diagnostics for the real-key path; produce an explicit sanitized receipt instead. Synthetic local tests may retain ordinary traces.

## Architectural concerns (HIGH / MEDIUM)

**UI-F1 — HIGH: readiness has independent unsynchronized owners.** `personal-runtime-panel.tsx:11–24`, `runtime-settings-a.tsx:24–34,74,82–83`, and settings `page.tsx:52–100,147` maintain separate readiness snapshots. Check admission action calls the parent's load while the async check is still pending. Subsequent polling updates only the child panel; it never invokes onChanged. After a normal noninstant check completes, the panel says ready but existing harness default/use-in-task actions remain disabled until an unrelated manual reload/mutation. Separately, successful FM key/model save or key deletion never invalidates/refetches either readiness owner, so a previously ready badge/actions remain visible after credentials change. Use one shared readiness owner or explicit state/invalidation propagation without remounting dirty editors. Confirm poll completion updates existing-card actions, and FM save/delete immediately removes stale ready UI.

**UI-F2 — MEDIUM: out-of-order polls can overwrite newer mutation state.** Panel `reload` has no request-generation/disposal check and setInterval does not serialize requests (`personal-runtime-panel.tsx:11–20`). A pending poll that read old enabled/check state can resolve after disable/cancel/new reload and restore the old ready/cancellable state or settingsVersion. Parent `load` has the same unordered independent personal list assignment. Scope reads to the current request/generation and invalidate in-flight results on mutations/unmount; do not introduce periodic paid checks. The backend may reject stale actions, but contradictory displayed readiness and repeated settings-version errors still violate the UI contract.

## Anti-pattern violations

No separate finding beyond the duplicated readiness ownership and unguarded asynchronous updates above. Ordinary state refresh is not a provider retry and is not itself an anti-pattern.

## Type / contract issues

**UI-F3 — MEDIUM: terminal states are rendered as backend enum codes.** `personal-runtime-panel.tsx:32` displays `pending/succeeded/failed` and `not_needed/pending/confirmed/unknown` directly in an otherwise Russian user flow. It also lacks an explicit cancelled label; current API maps cancellation to failed, which the domain reviewer should settle. Map documented states/reasons to clear Russian labels and distinguish check outcome from cleanup. Keep technical IDs/version metadata out of the compact primary view. Existing S3 cleanup labels provide an established pattern; no extra wizard is needed.

## Edge-case sweep

**UI-F4 — MEDIUM: failed initial readiness reads cannot be retried without losing context.** Panel initial list failure leaves state null; all buttons including “Обновить” are inside the state-present branch (`personal-runtime-panel.tsx:15,29–44`). User sees permanent loading plus an alert with no retry. Composer's personal list failure likewise sets error/personalnull and disables submit, while its retry button refreshes only the harness library and only appears for library errors (`task-create-dialog.tsx:48–59,108–122`). A transient personal-read failure forces navigation/reload and risks losing the typed task. Add explicit retry of the failed readiness read that preserves task text, selection and editor drafts; loading/error/unchecked are separate states.

Existing FM settings loadGeneration/modelVersion/keyVersion protections remain present and unchanged. Runtime library reload does not directly replace editor name/instructions, and S3 recipe dirty-state protection remains outside the modified surface. These are positive static observations, not executed race coverage. Composer rechecks personal.ready on submission and API authority remains necessary; no silent runtime fallback was found in the inspected UI.

## Test quality

**UI-T1 — HIGH: mandatory real-key test has no owned cleanup.** `e2e/personal-runtime.spec.ts:10–38` registers a user, saves a real FM key, creates a check and task, but stores neither owned identifiers for teardown nor a finally path. Success leaves credential/user/task/check data; failure can leave active execution until timeout with no confirmed cleanup. Capture created check/task/user IDs, settle or cancel only those resources, confirm sandbox cleanup, then remove scoped QA data through a reviewed test helper. Do not reset a shared DB or kill unrelated sandboxes. The local-only URL regex in `playwright.personal.config.ts:3–7` does not establish an isolated test database; require explicit isolated API/DB setup provenance for this paid gate.

**UI-T2 — HIGH: the new happy-path test cannot establish selected instruction consumption or exact output.** `personal-runtime.spec.ts:24,27` repeats the artifact path/text in both the saved instructions and task text; an implementation ignoring selected instructions still passes. Line36 uses substring matching rather than exact bytes; extra newlines/text pass despite known S3 failure history. It asserts no snapshot/default identity or cleanup404 and checks only absence of a visible cleanup label. Use a selected-only nonce/reference, exact bytes/hash and explicit readiness/snapshot/default/cleanup assertions. Keep actual internal probe artifacts hidden through normal routes; privileged fixture readback is separate.

**UI-T3 — HIGH: planned stateful UI coverage is missing.** The new personal panel has no dedicated test file; changed `runtime-settings-a.test.tsx` tests only the pure picker receiving a supplied boolean. The sole personal-runtime browser case covers happy check→new harness→task. It never exercises check completion unlocking an existing card (creating a new harness triggers parent reload and masks UI-F1), FM mutation invalidation, disable/re-enable, cancel/cleanup, default-only preservation, transient initial failure or a late stale poll. Add focused component/local API-browser regressions for those deterministic flows; reserve bounded real FM execution for root's live matrix rather than requiring paid calls to test races.

`test:e2e:personal` is genuinely explicit and refuses missing local URL/key; the test calls real configured HTTP rather than route-mocking its success. That is useful, but it is an operator-provided live gate, not a self-contained cheap real-API fixture. It currently does not verify that its supplied endpoint is isolated/live as intended. Existing ordinary E2E fixture now declares mode live while injecting demo sandbox implementation and synthetic personal-check artifact; those tests prove application route/UI wiring only. Their live label must not be cited as actual E2B/FM evidence. No claim that this fixture design itself authorizes production readiness.

The existing settings-load-race test remains a deliberately mocked deterministic UI test and retains its draft assertions. It does not replace missing personal-runtime state tests or real returned-app dependency tests.

## Process / done-ness gaps

Plan TASK6 named `personal-runtime-panel.test.tsx`; it is absent from this snapshot. TASK7 requires scoped root live personal check/task/cancel/cleanup after returned-code review, not just this one incomplete paid test. No tests were run by this reviewer and no PASS counts are assigned. Resolve findings before calling the new personal live gate with a real key.

Sibling API reviewer owns readiness identity completeness, settlePersonalCheck resurrecting invalidated outcomes/checkedAt drift, and old-generation pending-check convergence. This UI report does not duplicate those domain findings or imply they are cleared.

## Production safety

No runtime readiness bypass or fallback was added in the reviewed picker/composer; failed reads currently fail closed. User-facing state consistency and diagnostic secret retention still block acceptance. No main service, database, migration or external provider was touched for this review.

## Suggestions only (LOW)

The compact panel fits the approved A layout and reuses existing controls; no broad visual redesign needed. The small status line should show clear labels and actual checkedAt once the API semantics are fixed. Rendered desktop/mobile spacing/focus/overflow was not evaluated from screenshots in this static review.

## Open questions for the parent

The personal test assumes an externally started local app and real FM credential. Separate the repeatable injected-sandbox realAPI browser gate from explicitly authorized paid live proof, or document the current two-layer intent clearly; never count a skipped live case or fixture-mode live label as provider acceptance.

## Skipped checks

No tests/typecheck/lint/build/browser or provider execution by instruction. Backend auth/transactions/authority/parser/runner/migration reviewed by sibling agents, except reading DTO/settlement code to trace UI semantics. No claim of broad visual accessibility acceptance without a rendered view. No application/test code changed; only this scoped review artifact was written.
