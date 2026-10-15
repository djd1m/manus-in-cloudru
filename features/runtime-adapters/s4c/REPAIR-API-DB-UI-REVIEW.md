# S4c repair — API/DB/UI review

Exact complete capture `3438143a-4d8f-5c9c-9b4d-92d8bc90b705`, base `54c314153aad95b701f4da16190f285ffebb88cc`, in `/tmp/cloudru-manus-s4c-repair-review`; compared with initial28c3 snapshot. Not yet a delivered commit. Independent static review only; root/ops own execution gates. No product edits, tests, service or provider operations.

## Verdict

One bounded MEDIUM A1 remainder: actual API-backed browser failed/stale recovery is still missing. A2 is closed; the DB and component-level portions of A1 are substantially addressed. No new API/UI implementation defect established in this delta. Overall acceptance also depends on the companion runner review and exact delivered-source gates.

## A1 — partial closure; retain one causal browser case

`e2e/opencode-runtime.spec.ts` is unchanged from initial28c3. Its successful check/default/source/recipe paths and cancellation still contain no failed/stale OpenCode recovery through actual API/browser state. The accepted plan TASK-5 and initial review explicitly require this negative path. New mocked-response component tests do not turn it into an end-to-end observation.

Required minimal repair: extend the existing fixture/spec with **one** deterministic failed or stale OpenCode check/task-selection path, drive it through real API state and visible UI, then verify that readiness/launch is refused for OpenCode, Claude is not silently selected, and the task draft/explicit runtime survives recovery. Reuse the current fixture/server and explicit browser gate; no new testing platform, paid calls, broader race matrix or seeded browser PASS. Root reaffirmed this bounded requirement during this review.

Substantive closures inspected:

- `apps/api/src/__tests__/opencode-runtime-db.test.ts`: real PostgreSQL tests now settle an older check after a newer one is pending, verify the latest pointer still controls readiness, complete the current check, and invalidate after key change. These execute the real settle/readiness/FM services. The following model-change rejection occurs after readiness is already invalid, so it is not independent model-only evidence; no additional coverage expansion is requested here.
- The same suite changes the associated task owner, then task purpose, verifies readiness refusal and restores the valid baseline. It also proves source digest and recipe changes invalidate preparation authority while restored source authority succeeds. Synthetic success/source rows are appropriately fixture inputs to DB authority tests, not native success claims. Canonical real-DB collection remains intact.
- `personal-runtime-boundary.test.ts` extends the public-purpose injection test to an OpenCode selection. This is the existing route fixture boundary, not a substitute for real native dispatch or a new end-to-end foreign-user case.
- `personal-runtime-panel.test.tsx` now checks failed OpenCode presentation, no adoption of concurrently ready Claude state, and a recheck addressed explicitly to OpenCode. `task-create-dialog-personal.test.tsx` checks stale OpenCode global default, disabled submit, no task creation and preservation of typed draft. These are useful component-level proofs, accurately distinct from the missing browser case.
- Old route/config tests now reject still-unsupported Hermes rather than newly supported OpenCode, and a positive route test asserts OpenCode identity is forwarded to admission. This preserves the original rejection intent rather than merely dropping it.

## A2 — closed

`personalRuntimeAssetAvailability` accepts a runtime ID, selects the correct Claude/Codex/OpenCode label and receives the actual runtime at its route caller. The availability test checks the OpenCode unavailable reason. Its default keeps existing Claude callers compatible; readiness predicates are unchanged.

## Shared change check and limits

The only additional API service delta is the shared `inspectOpenCodeInstructions` call after selected skill staging and before profile guard in successful preparation. It uses the existing job deadline and existing failure/cleanup path; the task caller uses the same inspection helper. Its filesystem/shell semantics remain under the companion runner review. This delta does not alter default storage, owner locking, snapshot decoding or Claude-only web admission. No new service regression is established here.

This review does not assert any test PASS or native acceptance, and does not erase the initial report. Bind and recheck the actual delivered commit before closing the remaining browser item.
