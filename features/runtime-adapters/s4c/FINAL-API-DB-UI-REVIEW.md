# S4c final API/DB/UI delta review

Reviewed published branch head **`84e3d46dcf38b76008c7d8f9f2ed290a4a820b78`**, parent `9f3a0795eaeb20f74290908f870556df2794bbef`, in `/tmp/cloudru-manus-s4c-final-review`, 2026-10-15. Task is still waiting CI, not terminal delivery. Scope: the new94-line API-backed browser recovery scenario, against the previously reviewed API/DB/UI implementation. The adapter/profile-test changes belong to the runner reviewer. No source edits, tests or provider operations by this reviewer.

## Scoped verdict

**API/DB/UI source/test-design GO. A1 is now closed at test-design level; A2 remains closed.** No new concrete defect found in this bounded delta. This is not browser execution PASS or overall product acceptance: the separately reported fixture-marker issue still blocks the positive browser path and must be fixed, then root must run the complete exact-head OpenCode browser gate successfully. Recheck any subsequent delivered delta.

## A1 causal closure

`e2e/opencode-runtime.spec.ts:141` adds a real UI/API stale-readiness recovery case. It registers an account and waits for authenticated navigation, saves a synthetic credential through settings, enables OpenCode and starts its actual validation route. It waits for succeeded/confirmed before selecting an explicit OpenCode harness and typing a task draft.

A second browser page changes the FM credential through the actual settings UI. The test polls runtime-settings until OpenCode readiness is false, then returns to the original page and checks disabled submit, disappearance of ready choices, retained draft and no additional fixture agent dispatch. No database-ready row or runtime-settings response is fabricated for this browser scenario. The existing fixture simulates native execution, as in the positive test; that simulation is not represented as real OpenCode acceptance.

It then checks the visible stale explanation, initiates a new OpenCode check via UI and waits for succeeded/confirmed. Returning to the draft must restore the same explicit OpenCode revision and text. Actual task POST must complete with an OpenCode snapshot and that exact material revision, followed by confirmed cleanup/deletion. These assertions catch loss of draft/selection, stale readiness and silent runtime substitution along the exercised flow.

The fixture dispatch count is process-global, but this explicit config retains `fullyParallel:false` and both tests are in one file, so the reviewed scenario is not designed to race another test's dispatch count. The test uses ordinary visibility refresh and API poll waits rather than sleeps or weakened statuses. Actual browser behavior remains to be established by root execution after the known fixture repair.

No broader regression matrix is requested. Earlier DB/component closures and their limits remain in [repair review](REPAIR-API-DB-UI-REVIEW.md); original failed findings remain historical. This source GO does not close runner findings, seed readiness, activate main or establish native/live acceptance.

## 2026-10-15 fixture follow-up — 1590806

Reviewed exact published `1590806d80f062677bb9a1bd7fd6330f5355acf9`, parent84e3d46, in the same final worktree. Only `e2e/fixture-server.ts` changes; no product implementation or browser assertion changes. **Scoped fixture-design GO:** the missing observation shape is corrected without suppressing source absence. Root's actual full browser execution remains pending; task waiting-CI is not terminal delivery.

The OpenCode scan now derives requested roots from the issued scan command and derives files/markers from the sandbox-local `written` map populated by actual fixture `files.write` calls. It supplies markers even for an empty root (`[]`), counts the root plus distinct relative directories/files, refuses multiple active roots and a count over1000, and returns each written SKILL.md's bounded first8200 bytes. The production observer still performs its own shape and skill-name validation. This replaces the unconditional null-root response rather than fabricating selected metadata independently of writes.

The native source-task fixture now specifically requires a written `/workspace/.opencode/skills/.../SKILL.md` containing the selected marker before producing its fixture artifact. Removing selected staging therefore still fails this exercised source path. Personal-probe preseed refusal remains unchanged; the new stale-readiness browser case and all its assertions are byte-unchanged.

This map-based fixture does not model empty directories, symlinks, arbitrary shell quoting or real native discovery; filesystem/shell safety is covered by focused runner tests and later native acceptance. No broader claim is made from this browser fixture. No additional API/DB/UI correction found in this26-line delta; require root's exact159 browser result before recording execution PASS.

## 159 browser failure diagnosis — stale refresh trigger, execution not accepted

Root's actual positive flow passed, but the new stale scenario failed at `e2e/opencode-runtime.spec.ts:194`: submit remained enabled after `bringToFront`. Read-only inspection of `/tmp/manus-s4c-final-gates/test-e2e-opencode.log` and its archived trace confirms the original task page's last runtime-settings GET around22498ms; the second page changed the key at23084ms and refreshed at23097ms. `bringToFront` occurred around23119ms, with **no subsequent original-page runtime-settings GET** before failure. No incorrect handling of a newly received stale response is demonstrated.

`TaskCreateDialog` subscribes to document `visibilitychange`, checking visible state before refresh; it does not subscribe to generic window focus. `bringToFront` alone did not exercise that refresh in this observed run. Exact headless visibility-event behavior is inferred rather than recorded directly. Submit independently calls refreshPersonal before task creation and returns a visible recheck error if not ready. The accepted contract does not require introducing a new proactive cross-tab focus/polling mechanism.

Bounded correction direction: exercise stale submit through the existing readiness read, assert visible refusal/disabled state, zero new task POST/agent dispatch and preserved draft/selection; after actual recheck, explicitly deliver the existing visible-document `visibilitychange` event and await the real page readiness GET before recovery assertions. Alternatively explicitly deliver that existing event at the initial refresh boundary. Do not fake the API response/state, reload away the draft, lengthen timeouts, remove refusal assertions or claim automatic headless focus behavior. Re-run the complete browser scenario after the fixture/test correction; the earlier design GO is not execution acceptance.

## 35328e4 test-only correction — scoped GO

Reviewed exact `35328e445bac0c913ac36ed040499a82ce0b27c3`, parent1590806, in the final worktree. Only19 added lines in `e2e/opencode-runtime.spec.ts`; no product changes. **Source/test-design GO**, conditional on root's actual complete two-case OpenCode browser result and other final gates.

The stale path now asserts the retained explicit OpenCode choice, observes actual page task POSTs, clicks submit, waits for the real runtime-settings GET200 and checks the specific visible recheck alert. It retains disabled-submit, no picker, unchanged draft, zero task POST and unchanged agent-dispatch count assertions. Thus refusal is exercised through the product's existing submit readiness read rather than inferred from bringToFront.

After the real UI/API recheck succeeds, the test requires the task document to be visible, explicitly dispatches `visibilitychange`, waits for the actual page runtime-settings GET200, and retains the original exact runtime/revision/draft and resulting task-snapshot/cleanup assertions. It neither stubs readiness responses nor reloads away the draft. This simulates the existing lifecycle event to test its handler; it is not proof that the native OS/headless browser emits a visibility transition on focus. No timeout or assertion weakening found. Execution PASS remains root-owned and is not inferred from this review.

## 06f8cc5 selector-only correction — scoped GO

Independently inspected exact `06f8cc57a1c909cc5b5ca8466cacb07572975a73` versus35328e4. Only the stale-message locator/assertion changes in the browser spec: role alert filtered by the intended message, then exact `toHaveText` for that message. No first/nth selection, accepted alternate error, timeout or product change. The intended unique alert is asserted more precisely while all causal stale/refusal/recovery checks remain. **Scoped GO**; actual complete two-case execution remains root/ops-owned and pending at review time. No additional review scope or test execution performed.
