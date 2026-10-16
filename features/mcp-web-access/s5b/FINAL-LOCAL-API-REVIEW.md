# Final local API/UI review

Canonical source `2cdf86a2cf1980945dbdaf0eb919e44e60d48a82`, latest Autopilot delta `14fad70` (one test file, +5/-3 scoped alert/instructions locators) over reviewed `5930278`. Independent GPT-6 Astra. No product fixes, cloud/model/provider calls or native acceptance performed.

Retained plain-QE nonce `6ecc6623-a428-4a94-9270-38ce15d8ab2c`, revision `4f006ecdf9c3cf639ef1dae1677cab0cd1d5dcf9433f66a027df5764a9c8ba55`: independently verified71/71 measured hashes and reproduced compact-manifest revision. Read actual host and author structural delta/assessment. Prior four API conditions and ten runner conditions are preserved.

Canonical DB gate completed96PASS across16 file runs, independently summed from `/tmp/manus-s5b-combined-repair3-db.log`. Final browser gate `/tmp/manus-s5b-api-ui-repair4-mcp-browser.log` completed **1 passed / 1 failed (5.4m)**, whole-test timeout300s. Scoped stale-selection alert/draft/instructions assertions passed; later stale-readiness click waited indefinitely on a disabled button. **Verdict: NO-GO for complete local UI acceptance; API-T1, API-T2 and API-T4 verified, API-T3 remains open.**

Source checks completed: five changed test/fixture files are byte-identical between tested B head and canonical integration. Added account-identity host refusal has a valid counterpart that reaches transport. Changed runtime asset is tested at personal-readiness/admission seam. No-web snapshots now pass TaskRepository read. Unqualified Hermes UI case changes the fixture asset, requires a genuine API personal recheck for the offline default task, then restores qualification and rechecks; no successful readiness is inserted.

The new per-runtime recovery case starts from an explicitly persisted dispatched receipt (simulated interrupted worker state), invokes actual reconciliation, constructs a fresh host, replays the same UUID and asserts unknown_outcome with zero transport, then proves stale-generation refusal and one permitted fresh-generation dispatch. This is causal durable-ledger recovery evidence, not an actual OS-process crash or proof of the original upstream response; separate host transport/failed-charge and final-unit tests remain in the gate.


## God-object growth (BLOCKING)
No finding: latest delta is five test/fixture files only.
## Security violations (BLOCKING / HIGH)
No new product auth/ownership/key-encryption flaw. Local qualification control is confined to the explicitly gated test fixture; no product credential path changed.
## Architectural concerns (HIGH / MEDIUM)
None. Test fixtures remain distinct from native runtime evidence.
## Anti-pattern violations
No product finding.
## Type / contract issues
No remaining material source finding in assigned scope. Runtime asset changes are checked at readiness/admission, provider account/MCP bundle identity at host reservation, and no-web snapshot read at TaskRepository. These are the applicable seams; this review does not require inventing a new asset authority field or treating artificial persisted-snapshot mutation as a public exploit.
## Edge-case sweep
Account/schema/owner/purpose/config/generation/state/deadline negatives, all-runtime mixed final-unit search/fetch dispatch races, duplicate/conflict/cap and retained failed/unknown history are supported by the current combined test corpus. Normal reads of snapshots without optional web go through the actual TaskRepository without enrichment; historical wall-clock age is not a separate parser branch. No claim of real worker process crash or provider billing abort.
## Test quality

| Original condition | Current decision and causal evidence |
| --- | --- |
| API-T1 | VERIFIED. Existing four-runtime explicit/default availability/admission matrix plus new same-policy alternate-account host refusal/valid transport counterpart; changed operatorAssetRevision causes actual readiness/admission refusal; TaskRepository reads no-web snapshots unchanged. Browser reached and passed the new unqualified Hermes settings/default refusal, real personal API recheck, offline default launch and qualification restore. No seeded success rows in browser. |
| API-T2 | VERIFIED within local ledger contract. New per-runtime dispatched durable-state recovery invokes real reconcile and fresh host replay; same UUID returns unknown_outcome with one charged receipt and zero transport; obsolete generation refuses; current new generation dispatches once and increments retained spend. The initial dispatched row is an explicit fault fixture, not a claim of an observed upstream request before a real process crash. Existing real host dispatch/failed-charge, duplicate/conflict, final search/fetch races, deletion/rotation and actual maintained-server allowance1/2 tests all execute in96-test DB gate. |
| API-T3 | NOT VERIFIED. Scoped stale-selection assertions now pass; later stale-readiness click at line359 waits on a disabled button until300s timeout; subsequent assertions remain unexecuted. Earlier actual form selection/default, host errors, offline races, cancellation and unqualified Hermes cases did execute before the failure. |
| API-T4 | VERIFIED. Actual all-runtime loop completed the schema-valid port444 host invalid_arguments branches and exact unavailable-copy assertions before later line347 failure. Original deterministic fixture/text contradictions are fixed, not merely renamed. |

**Remaining API-T3, P1 gate gap / P2 test defect:** `e2e/mcp-web.spec.ts:351–359` navigates to tasks, fills the draft, rotates FM credentials and immediately tries clicking launch without establishing that initial personal/library state has loaded and launch is enabled. Actual `trace.zip` call `kuwp@1446` starts at147382ms and repeatedly logs “element is not enabled” until timeout. The preceding scoped alert/draft/instructions expectations completed at146925–146994ms. Thus original alert defect is fixed; the newly reached race remains a test orchestration issue, not a demonstrated product defect. Establish actual current ready/enabled state before rotating the key and exercise submit-time refusal deterministically; alternatively explicitly test the already-refreshed disabled/no-POST/draft state. Do not force-click a disabled control or extend the timeout. Final error points at cleanup GET380 because the expired test budget also prevents cleanup; that is not the originating hang. Full exact-source rerun remains required.

Rate-window pacing works in this run; no429 failure. Whole-matrix300s allowance covers planned real admission-window waits; individual assertion timeouts were not increased. Missing-readiness check now expects exact409/RUNTIME_UNAVAILABLE and unchanged task/receipt lists. The unqualified Hermes fixture changes real configuration identity and invokes actual check/admission/UI paths; its native executable is still substituted.

## Process / done-ness gaps

Actual evidence: `/tmp/manus-s5b-combined-repair3-db.log`16files96PASS (1+4+3+1+8+19+1+4+3+1+5+4+7+7+17+11). `/tmp/manus-s5b-api-ui-repair4-mcp-browser.log`1PASS1FAIL5.4m; error-context under `/tmp/cloudru-manus-s5b-repair1-review/test-results/mcp-web-keeps-native-web-a-9d004-nt-in-the-local-API-fixture-chromium/error-context.md` inspected. Latest browser file has zero diff between B14fad70 and canonical2cdf86a; only that test changed from5930278, so96DB evidence remains bound to identical implementation/test bytes; fresh measured71 hashes verified. Prior full unchanged-product gates remain separate evidence, not a successful final browser claim.

Actual fresh author structural delta and risk assessment checked: exact one-file locator change, no product/timeout/case weakening. Current failure is documented from trace, not inferred from prior run. Refresh only qe-api under retained flock, preserving original four conditions, other reviewer entry and host/history. Three implementation flags true; API-T3 and overall delta verification false. No native/E2B conclusion follows.
## Production safety
No operator/native actions performed. Reported image/create operational status is outside this review; no native GO or provider call claim.
## Suggestions only (LOW)
None.
## Skipped checks (transparency)
Reviewer read independently produced test logs and source; did not execute tests. Final UI acceptance waits for deterministic readiness setup and full successful run. Packaging/runner review and native acceptance remain separately owned.
