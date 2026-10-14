# S5a independent API/DB/contracts/availability review

**Verdict: CHANGES REQUIRED for the verification defects below.** Review began on complete snapshot `1d8ece3a-159b-50c2-ad46-c1eda13be3dc`, base `f297958`, then checked the relevant final delta at **`9c621f95ce37f9584bb6d89136450d9070df93ec`** in `/tmp/cloudru-manus-s5a-final-review`. API budgeting/contracts are unchanged through intermediate `0a6a3fcf`; final parser/UI/browser changes were inspected. This report contains the consolidated findings for this scope, not an acceptance claim.

Method: code-critic, project recall, S5A-AUTOPILOT-BRIEF, OPERATIONAL-POLICY and S5A-REVIEW-CHECKLIST. Scope: captured authority, strict host arguments/binding, reservations/dedup/reconciliation, migration and DB-test integration, availability/UI/citation/browser evidence. Provider/relay/SDK-output/guest MCP defects belong to the separate runner review. No source fixes, tests, provider calls, DB operations or operational changes were performed by this reviewer. Root/ops execution results are identified separately.

## God-object growth (BLOCKING)

No scoped module reaches the 700-line rule.

## Security violations (BLOCKING / HIGH)

No new independently established owner bypass or budget overspend was found in this pass. Account-row `FOR UPDATE`, SUM plus insert in one transaction and the unique task/generation/request key are present. The host closure obtains task/owner/binding from authenticated task creation; guest fields cannot choose those identities. Canonical input validation precedes reservation, and owner/task purpose/runtime/status/cancellation/deadline plus stored binding are checked. SQL values are parameterized. Receipts deliberately have no cascading Task FK, preserving consumed units after task deletion; their account FK restricts account removal.

### A1/A2 disposition — not blockers

Earlier provisional concerns were challenged and withdrawn before this report. An overlapping reservation may linearize at its active-task read under the account lock; retaining admitted units through pre-send cancellation is expressly allowed. The later DB check, local revoke flag and provider's already-aborted-signal check prevent the demonstrated ordinary stale/revoked cases. No actual post-cancel new-request dispatch or overspend was established. Require regression evidence at these boundaries, not a stronger invented zero-debit-after-cancel-commit rule.

A completed duplicate returning explicit `outcome_unavailable` with bounded known outcome metadata and no redispatch is consistent with root's clarified policy. Full fetched-body caching was not unambiguously required and is **not requested as a new retention feature**. Unknown/in-progress/failed outcomes remain distinct and all reservations remain consumed. The existing test's metadata-only duplicate behavior is not treated as a product defect.

## Architectural concerns (HIGH / MEDIUM)

The implementation reuses task admission/repository/execution and adds the two focused accounting models; no new endpoint lets a guest invoke an arbitrary provider or choose authority. Availability is separate from personal FM readiness, Codex reports web unavailable, and disabled/missing policy permits visibly offline ordinary tasks. Captured web bindings are versioned/strict and forbidden on personal runtime-validation snapshots. Host-only provider secret is not present in snapshot/availability DTO. No extra permission flow, billing system, task counter model or full-content cache is needed for the fixes below.

## Anti-pattern violations

No separate blocking stylistic finding.

## Type / contract issues

**A4 closed in final9c621.** Initial source-link rendering attempted to parse tool output after the existing Claude parser's 10000-character truncation, losing links for normal long fetch results. Final parser extracts bounded source URLs before truncation and the UI consumes the structured `sources` field. Added parser/UI cases and the fetch-only long-page browser path address that precise boundary. Ops reports that the new fetch-only positive path passed before the later ownership-negative failure. This is source/UI closure, not real native Claude acceptance.

Strict host canonicalization enforces query/argument/URL bounds and rejects extra fields; the exported lightweight input schema alone is not used as evidence of those enforcement bounds. Current active binding/state and host closure remain the relevant authority boundary. No raw query/body is needed merely to account for consumption.

## Edge-case sweep

Reviewed malformed/extra arguments, duplicate same/different arguments, owner/purpose/runtime mismatch, account/task caps, task deletion retention, key/policy/account identity, active versus terminal generations, cancellation before/after reservation, provider completion/settlement, fresh and historical/offline task behavior, and UI readiness failure. The code retains counters across all receipt statuses and does not replay on restart. Reconciliation settles only missing/terminal tasks or replaced generations; the accepted initial deployment is one API process, not a new multi-worker coordination guarantee.

The remaining concern is incomplete required executable proof of several causal boundaries, identified in A6 rather than asserted as invented runtime failures.

## Test quality

### A3 — HIGH: canonical DB gate never collects either new accounting suite

`scripts/test-db.mjs:24-29` still lists only the pre-S5 DB files. Both `apps/api/src/__tests__/web-budget-db.test.ts` and `web-capability-db.test.ts` use `describe.skipIf(RUN_DB_TESTS !== '1')`. Ordinary `test:api` therefore skips them, while `test:db` enables the flag but never selects these files. Neither new package command fixes that omission. A green canonical DB/API run is not evidence for the new transaction/budget behavior.

Fix direction: add both existing files to the established serialized DB-file runner, retaining their intentional in-file concurrency. Root manually executed the four new DB cases successfully on the initial snapshot; that useful result does not repair the permanent canonical-gate omission. Do not disable skips indiscriminately or parallelize shared DB spec files.

### A5 — MEDIUM: ownership-negative browser check races registration and tests anonymous access instead

`e2e/mcp-web.spec.ts:71-73` clicks the second user's registration button and immediately requests the first user's task/artifact without awaiting navigation or verified authenticated state. Thus it can send anonymous requests and receive401 before the new session exists, instead of exercising foreign-owned403 behavior. The primary registration earlier in the same test correctly waits for `/tasks`.

Ops reproduced this on initial1d8 and **again on final9c621**: expected403, actual401 at the ownership boundary; final log `/tmp/manus-s5a-final-gates/test-e2e-mcp.log`. Positive real-MCP/tool/source/download and the new fetch-only long-page checks completed before the failure. The later cancellation scenario was not reached. This is a causal fixture readiness defect, not proof of a product authorization bug.

Fix direction: wait for the second user's actual authenticated navigation/session before issuing the foreign-owned requests; retain exact403 assertions and the existing cleanup. Do not replace them with401/403 alternatives, arbitrary sleep, retries or a skipped ownership check. Then run the whole scenario so cancellation is actually exercised.

### A6 — HIGH: required capability race/recovery proof is missing at the actual service/DB boundary

The new budget suite has three cases (account-cap contention, URL units/dedup/deletion, task search cap) and the host-capability suite has one sequential case. They do not exercise the required concurrent2/task4/service admission, revoke while a provider request/body is in flight, cancellation after reservation before dispatch, stale-generation refusal, or reconciliation/key-policy change without resetting sums. Existing relay tests with a stub host are not equivalent to running `createTaskWebCapability` against its real receipts/task state.

The browser `S5A_WEB_HOLD` fixture performs and completes both tool calls, emits their results, and **only then** waits for cancellation. Even after A5 is fixed it proves ordinary task interruption after tool completion, not in-flight web abort/accounting. These are explicit brief/policy cases, not a request for new guarantees.

Fix direction: add focused deterministic real-DB/controlled-provider cases: gate a request after reservation and another during body delivery; revoke/cancel, release the gate, and assert dispatch/abort behavior, no stale guest delivery and retained consumed units under the accepted linearization semantics. Gate enough valid calls to assert2/task4/service busy refusal with zero extra reservation/dispatch. Exercise stale generation and startup reconciliation against active matching versus terminal/replaced tasks, plus key/policy change and deletion preserving account sums. Keep completed duplicate metadata-only semantics; do not add body caching or require zero upstream work after an already-dispatched abort.

## Process / done-ness gaps

The browser uses the built maintained MCP server and a real MCP client in the native substitute, and invokes real host capability with a fake provider. Its tool events are emitted only after those roundtrips: it is not merely a fixture inserting success without a tool call. The cited report currently uses a constant fixture URL after successful result checks; treat that as narrow fixture evidence, not proof of a native model selecting/citing sources. Root's actual Claude search/fetch→native events→cited download remains mandatory and separate.

Final source is9c621, but neither this report nor earlier mock/browser positives establish complete S5a acceptance. The final browser ownership failure and unreached cancellation must remain visible. Provider/relay reviewer findings must be included in the same corrective batch; no repeated source scan is needed for the unchanged API files merely because the provider delta changed.

## Production safety

Migration adds exactly the policy/receipt tables, nonnegative cap/unit constraints, account restriction and lookup/unique indexes. It does not delete existing tasks or reset receipts. Operator policy/key changes leave account identity/sums separate. Missing key file disables availability without exposing its contents. No migration execution or rollback test was performed by this reviewer; root owns those checks and activation.

## Suggestions only (LOW)

For stronger citation-fixture evidence, construct the fixture artifact from the returned normalized source URL and a test marker rather than a constant URL. This is not a separate blocking product finding because actual protocol calls and source results are already present; do not describe the local substitute as native model evidence.

## Skipped checks (transparency: what you intentionally did not check, why)

No tests, DB mutation, builds, provider/web operations, fixes or commits. Root/ops own execution; provider/relay/SDK retention and guest protocol implementation are reviewed separately. No additional platform, provider-account billing/no-overage promise, private-target probe or universal SSRF guarantee is required by this review.
