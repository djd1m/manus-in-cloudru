# Combined S5b independent API/UI QE

Exact integration: `52fa4609267ba12175a5b4fd09ce15485bf6af80` (Autopilot A112e7b3 + B261d0ae). Independent GPT-6 Astra. Scope: original API-T1/T2/T3/T4 meanings from INITIAL-API-REVIEW.md and REPAIR1-API-REVIEW.md, backend/shared authority and actual local DB/browser evidence. No native/provider/FM calls, product fixes or canonical evidence claims.

**Verdict: NO-GO for complete source-local S5b acceptance.** Major additions are substantive; required coverage and the full browser gate are still incomplete. No new product auth/ownership defect established. Product rate limiting is correct; the browser failure is test orchestration.

Formal plain QE host: nonce `61d32172-131f-4141-b6d9-c934504fada7`, revision `f44c90f2cf6239bbaa820ef704bd4c98ac86c2655ce73cabecbb12a7e4dc0d4b`. Independently verified71/71 measured files; compact manifest SHA256 exactly reproduces revision. Actual host and author delta/assessment read. Original API conditions are adopted into this reviewer entry for the first time; no earlier formal API bound history is invented. Runner entries/ten conditions and host snapshot remain untouched.

## God-object growth (BLOCKING)
No assigned-scope finding.
## Security violations (BLOCKING / HIGH)
No confirmed new product auth, ownership or key-encryption bypass. Old unqualified Hermes asset gating remains present at availability/admission/manager. Local fixture qualification and synthetic native envelopes are not real image/client evidence.
## Architectural concerns (HIGH / MEDIUM)
None beyond the finite original acceptance requirements below. No new architecture requested.
## Anti-pattern violations
No standalone new product concern.
## Type / contract issues
Original purpose-isolation/no-web schema and readiness conclusions remain. The new non-user test supplies a valid user counterpart and valid no-web probe counterpart, then injects a valid binding and checks schema/host refusal for all four runtimes. This is a real improvement over malformed-binding-only negatives.
## Edge-case sweep
Account-disabled/operator-disabled, absent configured account, fetch-only/both exhaustion, explicit/default admission, historical no-web schema reads, per-runtime callback UUID accounting and native-shaped UI flow coverage have materially improved. Remaining cases are precisely scoped below.

## Test quality

**API-T1 — P1, partial closure.** `apps/api/src/__tests__/hermes-runtime-db.test.ts:86` now exercises actual admission for four runtimes×explicit/default and compares availability reasons for independent disabled policies, configured missing row, stale revision and allowances; current no-web snapshots round-trip through schema. Missing readiness and failed-check refusal preserve task count. `web-budget-db.test.ts:89` isolates runtime/config/generation/policy/bundle/owner/task-state mutations; `web-capability-db.test.ts:104` adds all-runtime schema+host purpose controls. Remaining original contract gaps: A3's provider-account identity and asset identity mutations still are not exercised; unqualified Hermes admission remains explicit-only (`hermes-runtime-db.test.ts:181`), and browser fixture always supplies qualification. V9's new admission loop flips check.status to failed rather than changing asset/credential/source identity (existing separate identity tests are narrower). V10 uses newly admitted no-web rows, not historical snapshot fixtures through task repository/API. No claim these are product vulnerabilities: they are omitted agreed refusal tests. A change accepting a web binding under the wrong configured account/asset has no new causal falsifier here. Complete these finite negatives with otherwise valid counterparts and unchanged receipt/dispatch oracles.

**API-T2 — P1, substantial partial closure.** The final-URL host race now asserts exactly one dispatch and completed one-unit receipt (`web-budget-db.test.ts:192`); four-runtime concurrent same-UUID/conflict/failed-charge/cap/deletion controls exist (`:231`); actual maintained server callbacks connect to host+PostgreSQL for all four runtime snapshots and allowance1/2 (`web-capability-db.test.ts:139`). The four-runtime reconciliation/key-change/deletion case exists (`web-capability-races-db.test.ts:124`). These tests passed in the88-test DB evidence below. Remaining A4c distinction: the parameterized reconciliation case creates `reserved` receipts and reconciles them to unknown; it never advances them to `dispatched`, restarts/recreates the host and replays that charged UUID to prove no redispatch. The dispatched/body-abort path remains Claude-only. Preserve the now-proven shared callback semantics and add the required per-runtime dispatched→unknown/restart/replay no-refund control, rather than claiming reserved→unknown covers the full lifecycle.

**API-T3 — P1, partial closure with actual gate failure.** `e2e/mcp-web.spec.ts:107` now uses the real task form, waits for actual native options, selects them, focuses controls and submits with Enter. Real API personal checks establish fixture readiness; successful rows are not inserted. Source includes six default/explicit cases, three offline admission races, a captured-policy refusal, source/artifact assertions and draft preservation on library/readiness refresh. Hard-page draft persistence is not required or invented. However final actual run `/tmp/manus-s5b-api-ui-repair2-mcp-browser.log` completed **1 passed / 1 failed**, failing expected201/actual429 at submit128/default179. The matrix exceeds the same-IP10/60s product limit (`apps/api/src/app.ts:96`), shared with preceding Claude tasks; later assertions are not executed. Add bounded pacing/Retry-After-aware fresh UI submission or isolated appropriately paced scenarios, without weakening/bypassing product limits. Unqualified-Hermes UI prerequisite remains absent; missing-readiness assertion still only says not201 (`mcp-web.spec.ts:158`) and should assert the intended refusal rather than accept unrelated400/500. Full UI implementation verification remains false.

**API-T4 — original deterministic contradictions repaired in source; full browser confirmation pending.** Fixture now calls schema-valid `fetch_content` with public port444 and checks returned host `invalid_arguments`; disabled-account expectation matches actual prefix/reason text. The original SDK-validation-vs-host-error and exact-copy contradictions are gone. No independent new issue is invented under T4. Full all-runtime confirmation remains pending because the browser matrix stops on429; this reviewer conservatively leaves implementationVerified false until a complete run.

## Process / done-ness gaps

Read actual evidence, not author claims:

- `/tmp/manus-s5b-api-ui-db.log`:16 canonical file runs, **88 passed** (counts1+4+3+1+8+19+1+4+3+1+5+4+7+7+13+7). Confirmed four changed DB test files have zero diff from tested5dac9e8 to combined52fa460; this is valid component evidence, not a claim the combined full gate has finished.
- Combined typecheck exit0; API300 passed/88 DB tests skipped in unit command; sandbox317 passed; web36 passed. Dedicated DB run is distinct from those unit skips. Combined DB/build still in progress at this report checkpoint.
- Browser final B261d0ae is byte-identical for the measured browser files in52fa460;1PASS/1FAIL429. No completed six-native-case or native E2B claim.

Author's structural merge description is consistent with inspected disjoint source, but its statement that finite V1–V13/A1/A3 tests were added is broader than actual completed coverage. New risk assessment checked; actual rate-limit test orchestration is recorded under original API-T3, not misrepresented as product risk. Original API-T1–T4 are retained with independent current-revision evidence.

## Production safety
No cloud/provider/native calls. Existing pilot limits and native-vs-fixture boundaries remain explicit. No model/user spend inferred from mocks. No changes to retained host snapshot, plan or product source.
## Suggestions only (LOW)
None.
## Skipped checks (transparency)
Reviewer did not execute tests; independently read root-produced logs and source. Runner/packaging scope remains sibling reviewer-owned. Actual native acceptance is separate and pending.
