# Independent exact-byte review: one-N2 executable r2

2026-10-18, Astra. **SOURCE/PACKAGE NO-GO pending the remaining ownership-transition repair. Startup/admission remain NO-GO.** Original result-correlation and late-witness defects are corrected; ownership schema shape is unified but exit transitions remain incorrect.

Exact verified SHA256: packagec1edcf27c4174e73f94749ff99ecb2eb4ae97c1de08963b05b6d5338a63b1d65; binding67167ca80553f1cef2e323f4e8bbe96c40b84b81d98cd01b85edaf3da206ae42; driver23b983db6dbb4936d7cda8e910b52b277a9ba02bf78ce1c9aeb8ce6eda59305a; startup8e984deff8f99ad3c9cab0a3aaaf0d5b87a46a6d5138d597bfc7a842b1ebe2ee; ownership helper7f02abe611b70d99ee64232f639c859bccf89af8117ca01291a184889f8be45c; matcher39120b2980de14a22dbe79a0b72ce6e974321087413248150a0a59b78d68fc51; witness8c5035f84bdb9dfd4d95f2f778605b8d87baa6d9597138feeb79a008068b1fbe; offline receiptda4ce2abfe58455b4c3fb4d48ce06f1f8f26f392c1ac034dbd48fdb99ddc74d1.

Independently ran complete offline-check.cjs: exit0/PASS, including tree/dependency/source bindings, original AP-1 checks, ownership/matcher/early-witness tests. Additional adversarial calls to the exact ownership helper reproduced the remaining issue. No service, DB, E2B/model/provider or app admission performed; no package/product edits. Only this note written. dz recall consulted.

## P1 N2-R2-1 — legitimate exit/reparenting is rejected as identity reuse; dead-leader snapshot loses its anchor

`owned-process-identity.cjs:member` hashes PID, PPID, PGID and start time into lineSha256. `validateTransition` treats any changed line hash as leader/member identity change. A known child reparented to PID1 after its leader exits keeps the same PID, start time and PGID but necessarily changes PPID. Under allowLeaderAbsent=true this is currently rejected as OwnedMemberPidReused. Thus normal group shutdown can become UNKNOWN before remaining owned members are safely handled/absence confirmed.

The function also returns leader=current.leader, which becomes null after an allowed absent-leader observation. Driver shutdown stores that returned value as known and uses it in its next loop; validateTransition immediately requires saved.leader, so even an empty→empty follow-up throws OwnedGroupSchemaMismatch. Source locations: driver shutdown's `const known = validateTransition(...)` and subsequent `validateTransition(known, observed, {allowLeaderAbsent:true})`; helper's saved.leader requirement and return value. This prevents confirming a group that is already absent when cleanup starts.

Independent exact-helper reproduction:

- same leader PID/start/PGID, parent55→1: OwnedLeaderIdentityChanged;
- leader gone, previously known child PID/start/PGID unchanged, PPID100→1: OwnedMemberPidReused;
- saved live group→empty allowed, returned snapshot→empty: OwnedGroupSchemaMismatch.

Clarification: detached Node children are not unref'ed, so startup orchestrator may remain alive; immediate normal parent exit before admission is not guaranteed. This review does not claim every admission deterministically fails. The confirmed blocker is failure to handle legitimate shutdown/dead-leader transitions despite an explicit allowLeaderAbsent path. Initial fixture used an already-orphaned leader and omitted these lifecycle transitions.

Repair direction: retain an immutable leader identity anchor and accumulated known-member identities even when observation shows no leader. Separate stable identity (PID/starttime/PGID) from mutable parent relationship; allow only documented benign reparenting of already-owned members while rejecting unknown/new members after leader exit and true PID/starttime/group reuse. Maintain strict ancestry checks while leader is live and independent cwd/listener ownership checks. Do not weaken to PID-only or unconditional parent drift acceptance. Test startup-parent handoff, SIGTERM leader-first/member-later, known orphan remainder, initially absent group and repeated absence, alongside all existing foreign/reuse negatives. No real API/UI service is needed for these tests.

## Original P1 closure

**N2-2 result matching: CLOSED.** Driver now uses exact helper requiring managed tool name plus emitted native ID, or one uniquely named result with both sides explicitly unpaired. Missing/duplicate/wrong-tool/ID results fail; interleaved terminal cannot stand in for managed success. Parser source emits the required tool/unpaired fields. Tests cover adversarial terminal, duplicates, cross-ID and positive no-ID Hermes paths; caller still rejects selected managed toolError. No fabricated ID pairing added.

**N2-3 late witness: CLOSED for source scheduling.** Each executing audit iteration attempts the witness before discovery, with separate maximum12 attempts, original shared cutoff and finite SDK timeout. A successful early witness is retained; rapid audit-before-wrapper allows bounded remaining attempts without clock restart. Source-extracted tests cover early witness with117s seal, delayed wrapper, missing witness and deadline cases. Missing witness cannot satisfy final acceptance. This is sequential interleaving rather than unbounded parallel polling; no additional app/model/provider task is introduced. Existing audit40/40/81 and post-audit two copy operations remain separately counted. A fast task may still be inconclusive; no retry admission is granted.

**N2-1 schema shape: PARTIALLY CLOSED.** Startup and driver import one hash-bound helper and now serialize the same schema with leader/members. Live unchanged roundtrip passes. The remaining transition defect above must close before this P1 is accepted.

## Remaining execution boundaries

Original one-POST persistence/reconciliation/no-retry, auth/owner/current snapshot, exact paid-pair/ledger conservation, private audit/copy/UI equality, report/source and final-cleanup acceptance gates remain. Binding carries exact7a/fresh QA Next/dependency identities and reviewed F2 evidence hashes. False operational flags and null interpreter/entry/settings/SID/startup bindings remain deliberate no-execution gates, not evidence of current qualification. Fresh actual source/build/readiness/baseline/old404 and independently accepted startup are still required after source repair.

No additional product architecture or E2B exploration is needed to fix this operational helper. Preserve frozen r2 and issue a new reviewed revision with changed hashes/tests; do not enable live flags on r2.
