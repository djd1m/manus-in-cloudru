# S5b independent API/source review

Candidate: `f2ef8aacb91d61b1875b455d1ae58c498c752e62`; parent: `17c40d5617e13ebcd56080a6d3a67f43614e20c5`.
Reviewer: independent GPT-6 Astra. Scope: backend/shared contracts, authority chain, availability/readiness and ledger; source inspection only. No tests executed by this reviewer, no provider/cloud calls. **Verdict: NO-GO for source-local completion against the accepted S5b plan.** Required discriminating tests are missing/incomplete (findings below); this is not a claim that native execution has failed. No P0 or externally exploitable new backend defect was established by this inspection.

## God-object growth (BLOCKING)
No finding. Backend additions stay within existing responsibilities; manager changes are in-place and its candidate size is544 lines.
## Security violations (BLOCKING / HIGH)
No confirmed new external auth/ownership/key-encryption bypass. `tasks.ts` still authenticates and derives owner from the authenticated user; admission still locks that owner, requires their current per-runtime check and decrypts their FM credential. Web provider secret remains host-side. This is source inspection, not executed negative credential evidence.
## Architectural concerns (HIGH / MEDIUM)
No independent finding beyond required authority verification below. Existing localhost pilot boundaries and accepted native reexecution semantics are retained.
## Anti-pattern violations
No new standalone finding in the assigned backend scope.
## Type / contract issues
V5/V6/V7 add optional strict web-binding values and refuse a binding on runtime-validation snapshots. Historical no-web values remain parseable by the source schemas; the unchanged task repository uses the same union for reads. Historical-read and valid-binding/non-user negative tests are not supplied for the expanded contract (API-T1). `startPersonalCheck` constructs no binding and its route passes no host.

The Hermes prerequisite is enforced at availability (`web-policy.ts:39`), admission (`runtime-admission.ts:96`) and initial manager binding validation (`sandbox-manager.ts:158`). An old asset with no `webMcpClientQualification` therefore stays offline. Runtime identity comparison includes the parsed asset, so changing qualification changes readiness identity. This does not establish actual package/import/native qualification and does not treat optional metadata as full-rootfs attestation.
## Edge-case sweep
The existing reservation path retains row-locked account limits, task20/30 caps, duplicate task+generation+relay-UUID no-redispatch, and immutable charged units. The changed path also checks parsed V4–V7/user purpose, owner, task state/cancellation/deadline, runtime tag, bundle/config digest and matching stored binding fields. No refund/retry logic was added. New code does not silently remove an already captured binding when manager validation fails. Coverage of these properties across the added runtimes is incomplete (API-T1/T2).
## Test quality
**API-T1 — P1 / HIGH: mandatory authority/admission matrix is not implemented.** `apps/api/src/__tests__/web-capability-db.test.ts:33` checks availability only for Claude/Codex/OpenCode. It never admits a task, invokes the route/manager, or checks binding/relay absence; Hermes is omitted. `hermes-runtime-db.test.ts:82` adds a useful single explicit offline admission for an unqualified asset, but no qualified positive, default-selection variant, stale-asset web case, or V1–V13 matrix. There is no non-user A1 matrix or full A3 matrix across four runtimes. Existing runtime tests exercise ordinary offline identity; they do not establish the new managed-web chain. This leaves S5B-FR-1/4 and NFR-3/4, AM-1 and the A1/A3 contract unverified. Causal falsifier: remove web capture from Codex admission (or omit its host at the route); added API tests still exercise fabricated snapshots directly and do not detect the break. Add real-admission/route controls and per-condition negatives, including independent operator-disabled/account-disabled cases under explicit/default selection.

**API-T2 — P1 / HIGH: required accounting evidence stops short of the host and native callback seam.** `apps/api/src/__tests__/web-budget-db.test.ts:74` does run real reservation races with four runtime snapshots and verifies one search plus one fetch receipt, but no transport is invoked/counted. At lines90–92, donor bindings differ in generation as well as runtime/config, so all twelve transplant denials remain green when runtime checks are removed. `packages/sandbox/src/__tests__/web-mcp-server.test.ts:11` observes two different callback IDs for one repeated native JSON-RPC ID, but never connects those IDs to PostgreSQL or asserts allowance2→two charges / allowance1→second refusal. Existing duplicate/conflict/failed/unknown/generation/rotation/deletion cases remain Claude-only. A4b/c/d and AM-8's receipt-plus-dispatch oracle are therefore incomplete. Connect the existing server callbacks to the real host/DB in bounded tests; isolate runtime mutations from unrelated generation mismatches and run the required per-runtime dedup/history cases.

**API-T3 — P1 / HIGH: the named API-backed native browser matrix is absent.** `e2e/mcp-web.spec.ts:7` remains one Claude-only task flow; the change merely expects Codex availability to be true and neutralizes text. No Codex/OpenCode/Hermes user task, explicit/default selection, optional offline task, missing/stale readiness, Hermes prerequisite, V12 admission race, or V13 bound-stale refusal is exercised. Thus AM-7 and TASK-4's six native positives / three offline cases plus bounded refusal cases cannot pass by running this file. A wrong new-runtime route binding can ship while this browser gate remains green. Add the specified API-backed flows and observable draft/reason assertions.
## Process / done-ness gaps
No native or live acceptance claimed. Review uses exact candidate and its actual diff, requirements, both ADRs, implementation plan and Autopilot brief. `architecture/vision.md` and `architecture/degradations.md` do not exist in this candidate; accepted boundaries were read from S5b requirements/ADRs. `scripts/test-db.mjs` collects the changed DB files with RUN_DB_TESTS=1 and real local PostgreSQL; therefore missing cases cannot be resolved merely by executing the present selector. No root CI file was supplied. Product source and operational evidence were not changed.

Named confirmation coverage, source inspection only (titles need not match verbatim; substantive oracles do):

| Origin condition | Implemented evidence / gap |
| --- | --- |
| Q-S5B-1 / AM-1 | Partial availability-only V2; V1–V13 admission/launch/default matrix missing (API-T1). |
| Q-S5B-2 / AM-2 | Neutral copy and selected native component availability cases exist; default/native browser confirmation remains incomplete (API-T3). |
| C-RISK-1 / AM-3 | One Hermes manager mutation exists; primitive guard tests exist. Full cross-runtime post-injection manager mutation matrix is absent; sandbox reviewer owns detail. |
| C-RISK-2 / AM-4 | One unqualified Hermes explicit offline admission exists; qualified positive and changed-asset web authority test absent. Actual package qualification remains root-only. |
| C-RISK-3 / AM-5 | Same native ID yields distinct callbacks in maintained-server test; real ledger allowance1/2 bridge absent (API-T2). |
| S5B-T-01 / AM-6 | Nonstandard-port host rejection before reservation test exists; maintained-server→host version and per-native lifecycle matrix remain incomplete. Native evidence is separately required. |
| S5B-T-02 / AM-7 | API-backed native UI matrix absent (API-T3). |
| S5B-T-03 / AM-8 | Mixed-runtime last-unit reservation race exists, but dispatch, isolated transplant and per-runtime history/replay oracles incomplete (API-T2). |

AM-9 additionally adds task HTTP stripping coverage; the specified strict JSON import preview/confirm and recipe/source-parser confirmation extensions were not added. No unsupported mandatory-web contract was introduced.

| Requirement | Backend/source evidence and remaining verification |
| --- | --- |
| FR-1 | Extended admission/route wiring exists; coherent availability/default/offline/history matrix missing. |
| FR-2 | Existing relay/server reused; actual native initialization/list/results belong to later native acceptance; new browser chain untested. |
| FR-3 | Final native guards are called after injection; full before-FM mutations delegated to sandbox reviewer. |
| FR-4 | Schemas/admission keep personal checks web-free; valid injected-binding downstream negative matrix absent. |
| FR-5 | Row-lock/account/task cap preservation visible; new four-runtime reservation race; full host/history/callback bridge missing. |
| FR-6 | Shared cleanup retained; per-native web cancellation/deadline/relay-loss/late-handle tests not established here. |
| FR-7 | Old Hermes asset gating works by source and one DB admission test; changed/qualified paths and operational import/native evidence remain. |
| FR-8 | Managed guidance added; source/PATH/native artifact evidence belongs to sandbox/UI review and native acceptance. |
| NFR-1 | Owner/encryption authority unchanged; host-only provider handling visible; full causal sentinel matrix not supplied. |
| NFR-2 | Existing host limits/deadline/no-retry implementation reused; no expanded native lifecycle proof. |
| NFR-3 | Runtime-specific digest and parsed asset readiness identity exist; full A3 including asset negatives missing. |
| NFR-4 | Required test files are collected, but required cases themselves are incomplete; no test execution claim. |
## Production safety
No operational/provider calls performed. Existing provider DNS/redirect, SDK-buffer and bounded pilot limitations are accepted and were not reclassified as new defects. Actual image qualification/native acceptance remains a separate root gate.
## Suggestions only (LOW)
None.

## Open questions for the parent
Two source-visible holes deserve explicit fault tests under A3 before deciding severity, rather than being presented as demonstrated externally reachable vulnerabilities: (1) `web-budget.ts:28` compares only keys present in the incoming binding. For a running Claude host with no runtimeId, adding runtimeId to the stored V4 web object is not compared; the next request still passes the input-runtime test at line30. A bidirectional comparison or schema runtime refinement would discriminate that state. (2) reserve parses the asset but never checks Hermes qualification or compares captured asset identity. Removing qualification/changing asset on a stored executing V7 snapshot with unchanged web fields does not fail reserve; initial manager/admission guards do reject the unqualified snapshot. There is no normal public API here that mutates an executing snapshot in these ways. Root should use the explicitly required stored-authority mutation tests to settle the intended seam; this review does not inflate an artificial DB edit into an external exploit.
## Skipped checks (transparency)
Test execution belongs to root's separate local gates. Native runtime and hosted E2B acceptance are outside this read-only review.
