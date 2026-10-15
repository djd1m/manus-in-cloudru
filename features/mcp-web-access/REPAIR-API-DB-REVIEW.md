# S5a repair — API/DB review

Reviewed exact `62b4e56dbacf7dd9f664171276ae4ab7c9a267ec`, parent `9c621f95ce37f9584bb6d89136450d9070df93ec`, in `/tmp/cloudru-manus-s5a-repair-review`, 2026-10-15. Independent static review; no tests, provider calls or source edits. Root/operations own execution evidence. Provider/relay implementation is covered by the separate runner reviewer.

## Verdict

One narrow MEDIUM test correction remains within A6. No new API service defect established in this delta. A3 and A5 are closed at source level; their execution gates remain root-owned. A1/A2 stay withdrawn and A4 stays closed.

## A6 remainder — per-task saturation assertion is masked by global saturation

`apps/api/src/__tests__/web-capability-races-db.test.ts:48–51` starts two calls on each of two tasks and waits for all four provider dispatches before testing a third call on the first task. At that point `serviceActive >= 4` alone produces `busy`. Removing the per-task limit from the real capability would leave this entire test green. Thus the new test proves the service cap, but not its separately claimed two-per-task cap.

Minimal correction: start and hold only task A's two calls; attempt A's third while service capacity remains; assert `busy`, two receipts/units and two dispatches. Then start B's two calls and assert the service-wide rejection from another task with unchanged counts. Release all held responses. No product change or new test infrastructure is required. This is regression-evidence incompleteness against repair item 9, not a claim that the current cap implementation is broken.

## Closed changes and causal evidence inspected

- A3: `scripts/test-db.mjs:26` adds the budget, capability and new race suites to the canonical serialized runner, which already supplies `RUN_DB_TESTS=1`. The tests no longer depend on manually selecting omitted files.
- A5: `e2e/mcp-web.spec.ts:72` now waits for the second user's authenticated `/tasks` navigation before both exact403 checks. No arbitrary sleep, accepted401 or skipped boundary. Actual browser PASS must come from root's run.
- A6 pre-dispatch: the test at line59 uses a Prisma query extension to gate the real post-reservation task read; it executes the database query rather than replacing authorization with a success stub. Revocation then produces zero provider dispatch and a retained one-unit unknown receipt.
- A6 in-flight: the test at line83 holds an incomplete response body, revokes the capability and checks body cancellation, revoked caller outcome and unknown receipt. `web-capability.ts:49` now explicitly handles provider rejection after revocation as unknown rather than an ordinary failed outcome. The reservation remains consumed.
- A6 recovery and identity: line99 creates real active/terminal/replaced tasks and receipts, rejects a stale generation, preserves the active matching reservation, reconciles terminal/replaced ones to unknown, and checks key/policy/deletion behavior without resetting accumulated units. Existing budget tests retain account-lock concurrency, duplicate and boundary coverage.
- The fixture's provider response fields now match the stricter provider parser; its real local MCP causal path is retained. Browser cancellation still occurs after both tool results and is not described as proof of in-flight provider abortion; the new host/DB body fixture supplies that distinct proof.

No new full-response cache requirement, no stronger no-debit-after-cancel-commit invariant, and no claim that local fixtures establish actual native/provider acceptance. The original structured source metadata/UI fix is not reverted by this delta. The broader provider/relay, lockfile and sandbox changes belong to the companion review; this report is not a substitute for it or for root's gates.
