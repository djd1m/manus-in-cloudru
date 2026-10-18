# Independent review: first executable one-Hermes-N2 package

2026-10-18, Astra. **SOURCE/PACKAGE NO-GO. Startup and admission remain NO-GO.** Three material issues require correction and refreshed exact-byte review. False GO bindings are appropriate but do not resolve these source defects.

Frozen root `/tmp/manus-s5b-hermes-one-n2-executable-20261018`. Independently matched package3378e5bce97c58c7b9d91a1044e82912d77c84b6a3b3f36118ba294280b0805a; binding52624b37397b3a4dd0e9594ff6b0d70199886a508d1d7a6f20aa4a383dcb4ed4; driverafd310aeb73e96608c85d54af72a759f1795a5933e0072638f9d0ee3f9c2eec5; startupd0ad1db5766387e34bd0b8646c274467da92cf39f77df11d416f1aec7edbf025; witness8c5035f84bdb9dfd4d95f2f778605b8d87baa6d9597138feeb79a008068b1fbe; offline receipt13965b9016a645d0bd4dd173fb9451a8f550c2036424f06e14fe5ee552700a23.

Independently ran the complete package offline-check.cjs: exit0/PASS, including GO-false denial, hash/tree checks, exact-driver audit/deadline/admission/copy checks, witness fixtures and acceptance tests. Also executed a small in-memory reproduction using the actual extracted resultWithin expression; it confirms finding2. No services, E2B, real model/provider, DB mutation or product/package edits. Only this report written; dz recall consulted.

## P1 N2-1 — startup receipt cannot be consumed or safely shut down by driver

`start-owned.cjs:38–43,250` creates ownedGroups leader as `{pid,lineSha256}` and supplies no members. `driver.cjs:168–175` reads actual groupMembers with `{pid,started}`, requires `leader.started === original.leader.started`, then spreads original.members. The first comparison always fails against undefined for a live leader. Even bypassing that comparison would hit absent members. `driver.cjs:1092–1110` shutdown uses the same started/members schema and reports UNKNOWN for that startup receipt.

Causal scenario: all preflight bindings correct, API/UI successfully started and startup receipt accepted; admission driver rejects OwnedProcessIdentityChanged before POST and cannot confirm its owned group shutdown from this receipt. This is deterministic incompatibility, not a stale preflight or permission issue.

Repair direction: use one exact process-identity/receipt schema at production of receipt, driver consumption and cleanup. Preserve PID/start-time/group/cwd/listener checks and protect unrelated processes; do not weaken them to accept missing fields. Test actual startup-produced fixture→driver validation→shutdown adapter roundtrip, plus PID reuse/missing/foreign-group cases. No live process startup is required for this schema test.

## P1 N2-2 — anonymous unrelated tool result can be counted as managed success

`driver.cjs:850–857` resultWithin accepts the first result between sequence boundaries with matching ID **or both IDs absent**, without requiring the result's tool name to match the managed call. Hermes parser explicitly emits `data.tool` and can emit absent IDs. Later success checks only selected result.toolError/output.

Independent extracted-expression reproduction: managed search call(seq1,no ID), unrelated terminal result(seq2,no ID,toolError=false), actual managed search error(seq3,no ID), later fetch(seq4). The current matcher selects terminal and ignores the managed error. With a similarly interleaved terminal result after fetch containing expected domain text, two completed host receipts and a report, the oracle can claim successful native managed results that were never observed. Provider receipt completion alone does not prove delivery to the native client.

Repair direction: require exact managed result tool identity, respect emitted ID when available, and require unambiguous no-ID result within the corresponding call interval; absent or ambiguous identity must stay unproved. Keep no-ID observations unpaired, not synthesized IDs. Add adversarial interleaving/error/duplicate/unknown-tool results and positive Hermes no-ID tests on the exact final extraction/driver. Do not just change test labels or rely on model sequential behavior.

## P1 N2-3 — mandatory wrapper witness is deferred until audit capture finishes

`driver.cjs:754–783` awaits all captureTaskAuditWhileRunning before attempting its only wrapper process inspection, then uses the same audit cutoff for witness and two copy operations. A delayed valid audit may seal near117–120s, or the wrapper may finish between capture and inspection. The mandatory witness becomes unobtainable even though it was observable earlier. The model prompt's20second hold is voluntary and not a causal scheduling guarantee. Current tests isolate witness fixtures/audit policy and do not cover this combined timeline.

Repair direction: acquire a finite early witness while the same owned task/SID is executing, alongside audit polling rather than after it. Use shared absolute admission/product cutoff, explicitly bounded concurrency and witness handle/SDK count, no lifetime extension or extra task. Persist a completed early witness and stop its retries; audit failure still fails N2. Preserve copy original120s/product constraint. Add fake-clock combined tests: early wrapper then late audit; audit before wrapper readiness; wrapper exits before late audit but earlier witness retained; missing/ambiguous witness, cutoff shrink/latency and no post-cutoff acceptance. Fast completion without any valid witness stays inconclusive and never earns replacement admission.

## Other corrections and preserved strengths

README's “composite amendment/bridge not adopted/accepted” is stale relative to the adopted contract and independent reviews. Update narrative and evidence references while leaving execution flagsfalse until fresh actual binding. This is secondary to the three source blockers.

The package correctly persists the sole attempt before UI POST, reconciles uncertain outcomes without retry, retains unresolved ownership, checks authenticated owner/readiness/current snapshot, requires two completed receipts and final4/4 conservation, verifies private audit/copy/UI byte equality and report/source facts, and delays accepted=true until final conservation/cleanup. AP-1 absolute cutoff and remaining-time propagation are integrated; its tests passed. These positives do not cure the untested ownership schema, result correlation or witness scheduling gaps.

The witness correctly handles Python console-script/interpreter topology, fixed-output sanitization and same-namespace parent checks; its proc fixtures cover many failure cases. It remains trusted-guest observation, not loaded-byte hostile attestation, and requires bound entry/interpreter hashes. Those hashes are currently null and must be independently bound before any future admission, alongside historical SIDs/settings/startup receipt/PIDs and actual fresh baseline/readiness.

Source/build/dependency and QA4234 tree binding are candidate evidence, not service GO. Fresh account/history/schema-open0/current-ready/old404 and reviewed startup readback still remain required after corrected package source GO. No product/accepted-doc changes or new resource authorization follow from this review.
