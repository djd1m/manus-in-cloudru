# Codex approval digest — independent DB test repair review

**GO for the focused APPROVAL-T1 source/local-DB repair at final Autopilot SHA `ab53de3e30dc93a43d040b782fe165da609e2e7c`. Canonical real-PostgreSQL gate completed97PASS across16 files, including the new stale-digest case and existing real admission capture cases. No pinned-native approval compatibility, paid QA or release GO is claimed.** Independent GPT-6 Astra; no source mutation or DB/E2B/provider calls performed by reviewer. Final checkout HEAD independently confirmed; tested authority/admission files have no working-tree diff from that commit. Root executed the gates; reviewer inspected completed logs.

Inspected exact Git object diff from delivered `4da1307639b56efb1f388687a133f49d6c3fc5f0`: only `apps/api/src/__tests__/web-capability-db.test.ts`,65 additions/1 deletion (createHash import plus one test). No product changes, mocks of Prisma/transaction/reservation, skip broadening, provider bypass or assertion deletion.

## Causal refusal

New test at `web-capability-db.test.ts:138` computes the actual historical Codex v1 digest literal and asserts current Codex digest differs. Both stored V5 snapshot and supplied host binding contain the same old digest. Both snapshots pass the real ExecutionSnapshotSchema. Owner/user, user purpose, executing state, future deadline, runtime tag, actual current bundle digest, account/revision and generation all agree with their stored counterparts. Account cap3 and one historical search unit leave room; task cap also has room. Fresh request UUID avoids duplicate/replay denial.

Therefore current-policy configDigest comparison in `web-budget.ts:31` is the causal rejection: removing that comparison while retaining stored-vs-input equality would allow reservation/dispatch, breaking expected stale_task, zero transport and unchanged ledger assertions. The test is not passing because of a forged owner, changed bundle/generation, exhausted quota or malformed snapshot.

The rejection oracle is zero **new** receipts/spend: one deliberately retained historical completed receipt remains exactly equal, transport spy has zero calls, aggregate stays search1/fetch0. It intentionally does not pretend historical spend is zero. The subsequent fresh-v2 positive creates exactly one completed receipt and one fake transport dispatch; total becomes two receipts/search2, with the historical row still byte-equivalent as returned by Prisma.

## Admission capture versus fixture construction

The new test itself manually persists freshSnapshot via webSnapshot; that is a valid host/reservation positive but must not be described as calling runtime admission. Actual capture is already covered in the same candidate by `apps/api/src/__tests__/hermes-runtime-db.test.ts:87`: its four-runtime loop at92 and explicit/default loop at108 invoke real `authorizeRuntimeLaunch` at147 and assert captured `web.configDigest === webMcpConfigDigest(runtimeId)` at148–149. Codex is included. Combined with the new explicit currentDigest!=historicalDigest assertion, this provides the requested current-v2 admission/capture and host-positive coverage without duplicating the existing admission matrix.

Discrimination: if admission keeps capturing the old literal while helper becomes v2, the existing admission assertion fails; if host accepts old-v1 internally matching authority, the new refusal assertion fails; if current digest is reverted to v1, the new not-old assertion fails. Both files executed on final source: web-capability-db18PASS and hermes-runtime-db7PASS, as part of the complete canonical DB gate.

## Real DB and execution boundary

The file instantiates real PrismaClient, connects under RUN_DB_TESTS=1 and invokes real createTaskWebCapability→reserveWebRequest→PostgreSQL row-lock transaction. Only upstream provider transport is replaced with a deterministic response, carrying a synthetic host-only sentinel; no real provider request is needed. Existing canonical `scripts/test-db.mjs` includes both web-capability-db and hermes-runtime-db and sets RUN_DB_TESTS=1 against isolated local PostgreSQL. The ordinary unit command's skip cannot establish this result.

Task/receipt/account cleanup is scoped to the test's random account/task IDs. Assertions preserve historical rows during both calls; fixture cleanup after assertions does not reset product QA history. Existing other-runtime digest preservation tests remain unchanged by this test-only commit.

## Actual completed local evidence

Independently read `/tmp/manus-s5b-approval-final-db.log`:16 successful file runs,97 tests total (1+4+3+1+8+19+1+4+3+1+5+4+7+7+18+11). Root reports canonical npm run test:db exit0 using isolated synthetic PostgreSQL schema s5b_codex_approval_20261017. The log confirms real suites ran, including web-capability-db18 and hermes-runtime-db7; none of these are the unit command's skipped DB cases.

Other completed logs inspected: typecheck clean/root exit0; API300PASS with97 DB tests skipped only in that unit command; web36PASS; standalone full sandbox29files348PASS0FAIL. Root reports an earlier concurrent sandbox run had three timing/late-spy failures under CPU concurrency; those historical failures are not erased or relabeled. The standalone rerun is the successful sandbox evidence. Root additionally reports API build exit0; browser gate is separate and not yet established by this focused report.

## Completion limits

APPROVAL-T1's requested causal old-policy refusal, unchanged-history/no-spend oracle, current-policy host positive and actual admission capture are now source-reviewed and locally executed on finalab53de3. No remaining material concern in this focused test repair. Do not broaden this GO to TASK10 pinned Codex effective-policy proof, TASK13 genuine native callbacks/results or the whole release. The original native approval-denied task remains failed web acceptance despite completion/cleanup and zero provider charge. No code edits, commits, services or paid operations performed by reviewer; only this report updated.
