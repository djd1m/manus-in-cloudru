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
