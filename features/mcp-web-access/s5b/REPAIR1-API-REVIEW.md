# S5b REPAIR1 independent API/source review

Candidate `2cc0215dc544c68e506cd9868b21ae6172230946`; repair base `f2ef8aacb91d61b1875b455d1ae58c498c752e62`; full feature base `17c40d5617e13ebcd56080a6d3a67f43614e20c5`. Independent GPT-6 Astra; source-only backend/shared/API/ledger and API-backed browser review. Read original review, repair diff and relevant combined feature source. No tests executed, no native/FM/TinyFish/cloud calls, no product changes. Initial f2 test evidence does not establish 2cc test results.

**Verdict: NO-GO for source-local completion.** Repair makes substantive progress, but all three original findings remain partially open. New browser assertions also conflict deterministically with the fixture/source behavior. No new externally reachable backend vulnerability is asserted.

## God-object growth (BLOCKING)
No new finding in assigned backend scope.

## Security violations (BLOCKING / HIGH)
No confirmed auth, ownership or encrypted-FM-key regression. Actual backend/shared authority code is unchanged by REPAIR1. Old Hermes assets without `webMcpClientQualification` still fail web availability/capture/initial manager binding checks while ordinary offline admission remains possible. No claim that synthetic fixture qualification proves actual installed MCP packages.

## Architectural concerns (HIGH / MEDIUM)
No additional architecture request. Existing canonical host, ledger and maintained MCP server remain the right seams to exercise.

## Anti-pattern violations
No additional product finding.

## Type / contract issues
Original source conclusions stand: optional V5–V7 bindings preserve no-web shapes; validation snapshots reject web at schema level; readiness includes parsed asset identity. Original open questions about asymmetric stored-binding comparison and asset mutation at reserve are still untested, not promoted here into externally reachable vulnerabilities.

## Edge-case sweep
Real callback/DB tests and single-field transplant stimuli are genuine improvements. Specific remaining finite cases are below; no demand for a broader architecture or unbounded test expansion.

## Test quality

### API-T1 — P1 / HIGH, partially repaired: authority/admission matrix still incomplete

Locations: `apps/api/src/__tests__/hermes-runtime-db.test.ts:86–132`, `web-capability-db.test.ts:37–65`, `packages/sandbox/src/__tests__/sandbox-manager.test.ts:362`.

The added admission test now calls real `authorizeRuntimeLaunch` for all four runtimes with both explicit and default selection, independently covers operator-disabled and account-disabled, checks revision mismatch/search-zero, and has a qualified positive. That closes the original missing-capture falsifier. However:

- V3's configured-but-absent account row is replaced with `accountId: undefined` at line113, which never exercises the DB miss branch.
- V6 fetch exhausted/search positive and V7 both exhausted are absent. Removing the fetch-allowance predicate from admission and availability leaves these new tests green.
- V8/V9 readiness negatives, V10 historical no-web reads, V11 unqualified Hermes default selection, V12 availability→capture race and V13 stale captured authority are not added to the required four-runtime/selection matrix. The original unqualified Hermes test remains explicit-only.
- A1's valid injected web binding on non-user snapshots and A3's owner/purpose/generation/policy/account/config/asset/cancel/nonexecuting/deadline negatives are not exercised through all required consumers. One OpenCode manager non-user rejection is useful but does not replace schemas+host/DB for each runtime. Existing Claude negatives and offline runtime identity tests remain narrower.
- The admission-only test's final zero-receipt assertion cannot show zero relay/provider behavior: it never launches or creates a host. Browser positives now cover the route chain, but the above denial chain remains missing.

Complete the named finite cases with valid counterpart controls and zero-dispatch/unchanged-ledger oracles. Do not mark V1–V13/A1/A3 complete based on the new test title.

### API-T2 — P1 / HIGH, partially repaired: native accounting/history coverage remains incomplete

Locations: `apps/api/src/__tests__/web-budget-db.test.ts:89–103,117–160`, `web-capability-db.test.ts:103–155`, `web-capability-races-db.test.ts:94–105`.

Closed portions: runtime/config transplant stimuli now change one binding field rather than donor generation; the real host mixed-runtime search race counts exactly one transport dispatch and receipt; maintained server callbacks now reach real host/PostgreSQL for allowance1 and2, retaining the repeated native JSON-RPC ID and distinct relay UUIDs. These are substantive causal tests, not title-only additions. Callback test uses a Claude snapshot, appropriately proving the shared protocol-to-ledger bridge rather than native executable interoperability.

Remaining A4 obligations: the host race only searches; final fetched-URL transport/receipt race remains reserve-only. All subsequent dedup/conflict/fresh-ID/failed-charge checks explicitly select `hosts[0]` at line142 (Claude). The added unknown-charge no-refund check also uses the existing Claude-only `ownedTask`. Per-Codex/OpenCode/Hermes concurrent duplicate/conflict, failed/dispatched→unknown, generation/reconciliation/restart/key-rotation/task-deletion retention cases are still absent. A native-only omission in replay/history handling would not be falsified by these additions. Parameterize the required host/history cases and add the final-URL dispatch oracle; keep the now-working callback bridge rather than replacing it with fabricated UUIDs.

### API-T3 — P1 / HIGH, partially repaired: browser negatives and UI submission contract remain incomplete

Location: `e2e/mcp-web.spec.ts:97–220`.

Closed portions: fixture uses the actual API for settings, checks and task admission; personal readiness is obtained by POSTing runtime validations and waiting for completion, not by inserting successful readiness rows. Six runtime-shaped default/explicit tasks now pass the actual route/manager/host/MCP fixture chain, with source/artifact assertions; three account-disabled offline tasks and cancellation/error flows were added. The generic SDK/native-event substitutes are honestly local integration fixtures, not native acceptance.

Still missing: stale-readiness UI case, unqualified-Hermes reason/offline case, V12 availability-before-capture change, V13 bound-stale refusal, draft preservation on refusal/reload, keyboard-reachable task-create submission and explicit selection through task-create controls. `submit` at107 uses direct API requests throughout; inspecting task pages does not test the form's selection/default state. Missing-readiness coverage at137 merely expects not201 and can pass on unrelated400/500. Add exact expected refusal/status and unchanged task/ledger assertions. Existing settings enable/check clicks are useful but do not satisfy task-create UI negatives.

### API-T4 — P1 / HIGH: new browser loop cannot reach its required later cases with the authored fixture

Locations: `e2e/fixture-server.ts:102–107`, `e2e/mcp-web.spec.ts:187,192`; causal source `packages/sandbox/assets/web-mcp-server.ts:66–69`, `apps/api/src/services/web-policy.ts:44`, `apps/web/src/components/task-create-dialog.tsx:144`.

The error fixture sends `{query:'', browser:true}` to the server's strict search input schema. The maintained SDK rejects the extra `browser` key before the callback reaches host canonicalization. Its emitted text is `Input validation error: Invalid arguments for tool search: ...`, not the host category `invalid_arguments` required at line187. Inspection of installed SDK `server/mcp.js:125,166–178` confirms validation precedes execution. Thus this is not the planned host-error proof and the assertion cannot pass with the declared input. Use the already specified schema-valid fetch URL `https://example.org:444/` (or another explicitly justified host-validating input) and assert host entry plus zero reservation/dispatch.

There is also an independent exact-copy failure at line192: disabled account reason is `Веб-доступ отключён оператором`; task-create prepends `Веб-доступ: ` and renders `Веб-доступ: Веб-доступ отключён оператором`, while the test expects exact `Веб-доступ: отключён оператором`. Align the test with actual agreed rendering (or make an intentional copy correction). These are source-proven assertion contradictions; this reviewer did not execute Playwright or claim an observed test failure. Because all runtimes share one loop, the first runtime's assertion stops the later cases.

## Process / done-ness gaps

The original required test selector collects changed DB files. New real-DB assertions require execution on the exact repaired SHA; root's prior71 DB passes belong to f2. No claim of repaired PASS, all-three native success, observed locked-image qualification or publication readiness.

Original eight-condition accounting: AM1 partial (T1); AM2 neutral wording present, actual selected/default form coverage incomplete (T3); AM3 native manager/guard repairs delegated to sandbox reviewer; AM4 qualified/unqualified admission improved, stale asset/default/browser evidence missing (T1/T3); AM5 callback→real DB allowance1/2 bridge now exists; AM6 original host invalid-port test exists but browser fixture invokes SDK rejection (T4); AM7 partial (T3/T4); AM8 search dispatch race improved, fetch/history matrix incomplete (T2). AM9 import/recipe/source validation confirmation remains unchanged and incomplete.

Requirements: FR1/4/NFR3/4 remain limited by T1; FR5/NFR2/4 by T2; FR1/2/8/NFR4 by T3/T4. FR3/6 and NFR1 require sibling sandbox/security review and execution. FR7 old-asset gating is preserved but operational qualification/native evidence remains root-owned. This assigns all12 requirements without inventing completion percentages.

## Production safety
No provider/native calls or canonical evidence edits. No reopening of accepted localhost pilot, SDK memory, remote billing-abort or image-attestation limitations. User's latest native-web-for-research restriction is not used to expand the review into new task-policy architecture.

## Suggestions only (LOW)
None.

## Skipped checks (transparency)
No tests run by this reviewer. Root owns exact-source local gates; actual native runtimes, E2B, locked-image qualification and provider acceptance are outside this source review. Sandbox/packaging reviewer owns those source details. Only this report was written in the root repository.
