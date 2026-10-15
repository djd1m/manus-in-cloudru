# Independent S4d final staging and cutover review

Disposition: **SCOPED GO for the reviewed staged release and operational cutover script. No blocking findings.** This is review, not execution approval or an activation claim. Root must supply the bound arguments and make its separate cutover decision; the script must pass its fresh process/data/quiet guards.

Reviewed on this Mac independently of the operations author. AGENTS.md and project recall consulted. No stage/cutover execution, tests, process signals, DB connection, provider request, owner login, private env contents or secret-derived digest reads. Only this report was written. Public staging/QA-stop receipts, scripts, candidate/previous/installed plists, file modes and local Git references were inspected.

## Exact reviewed bindings

- Published integration: 5d838156ba617a7041f145603415e554a9a3250b; local refs/remotes/origin/master independently equals it.
- Published tree: d36d4583e7c4a7913ac136ec5fdbf0c8cc6ea141, independently resolved from the object.
- /tmp/manus-s4d-code-cutover.mjs SHA256: d9672fa863c9664d03e6aa3a6655a78472b241a934dcc3568f6d3e50330e4185.
- /tmp/manus-s4d-stage-library.mjs: 998f8d0ed51b2f8300dd5d75f408d05d0fdb2b29183fccdefcef7cd44fe08ad7.
- /tmp/manus-s4d-stage-plists.py: 59bb337de1504e6cf78ea405c87f4a277ae103f752fdfa2647070a0f4cfffc72.
- Actual receipt /Users/dpzhechkov/Library/Application Support/cloudru-manus/staging-ops/s4d-5d838156/STAGING-RECEIPT.json: ea686e21a6f8a820714f904e11364be5f8fb74619c4d279c0fb9aa5fb7412330.
- Actual candidate API plist: 2cf8f6240a8d35e8fae677ba6317815c383db6f46a8de657212dd2ad53da4d85.
- Actual candidate web plist: 8f064eef1db21b4fad22c5be776d9251ac9934b737ba6a5a709f6f0a97edd74e.

All listed script/receipt/plist hashes were independently recomputed from those public artifacts. Both candidate hashes equal the reviewed receipt. Both currently installed plists still equal staged previous bytes at review time. Candidate API changes only working directory and program arguments; web additionally changes NEXT_DIST_DIR to .next-s4d-publish. Actual candidates bind the exact new Library release and versioned config. Existing TLS, loopback host/ports, logs, labels and launch behavior remain inherited. Config-directory mode0700 and new env/four asset modes0600 were inspected without reading env contents.

## Completed stage evidence

The bound receipt records STAGED_NOT_ACTIVATED, seven successful dependency/generate/build commands, 1275 accepted tracked blobs verified before and after build, helper source/dist08be25b26c0fa5deccdb9cbcd5b6caee1f0f516b131934eded1b7781487868fe, identical old/new MCP bundle, four accepted compiled descriptors, and factory network allowOut37.44.197.215/32 plus8.8.8.8/32, denyOut0.0.0.0/0, publicfalse. The staging implementation checks these conditions before an accepted receipt. This review relies on the completed stage evidence; it did not rerun builds.

Four runtime descriptors retain existing operator-observed template/build facts and null imageDigest. Hermes CLI remains literal Hermes Agent vunknown (2026.9.24). No complete image/source attestation or fresh provider measurement is implied. Current helper/operator revisions may naturally invalidate old personal readiness. No readiness/default rows are seeded.

## Critical QA protection correction verified

Snapshot SQL protects the union of every base table in QA/public, every base table in QA/s4d_liveqa_20261015, and every web_provider_account_policies / web_request_receipts base table in all non-system QA schemas. This is one schema-qualified enumeration; overlaps are naturally deduplicated and dynamically discovered additional ledger tables are included.

Public16 / S4d18 / cross-schema-ledger28 are separate lower bounds on the actual enumerated sets, not a mistaken public22 requirement or restrictive fixed table list. Root/OPS supplied the fresh ledger28 inventory; QA-stop-attempt2 records public16 and S4d18 with whole-data equality. I did not query the database to remeasure them. The script measures them fresh.

Exactly the same QA union is compared after drain, after new API startup, at final readback and in the pretraffic rollback predicate. Whole main/public tables (minimum18) are likewise protected. Both comparisons detect table additions/removals as well as row/ciphertext/counter/default/policy changes. Existing TinyFish account/policy/allocation/usage and encrypted user settings are preserved as actual rows, without reconstructing values from assumptions. Row contents remain in memory; output exposes table names/counts/equality only. The former actual-S4d omission and public22 confusion are closed.

## Cutover and failure boundaries verified

1. Cutover requires explicit root GO, publication SHA equal to local origin/master, accepted stage status/commit and exact reviewed receipt digest. Candidate plist digests, installed previous plist bytes, helper, MCP and all four raw/compiled runtime descriptors are rechecked.
2. Protected config equality allows only four descriptor paths plus specified outbound CIDRs. DB remains main manusru/public on loopback55433; old/new DATABASE_URL must match. TLS remains enabled; operator key-file reference is unchanged. Private config or key/ciphertext hashes are not emitted.
3. Fresh old API/web LaunchAgent identity includes config reference, cwd, PID, process start time and sole loopback listener. Identity guards run again at the stop boundaries. Historical PIDs are not authority. QA/test listeners cause failure; this script does not stop them.
4. Quiet counts cover active tasks, pending personal checks, unsettled preparation/create outcomes and cleanup. Only exact task ef04c6d1-7442-457f-8b67-1bad28ed0e81 can be excepted, and only if actually failed lifecycle-v1, null sandboxId and not_started create outcome.
5. Web stops first with a removal barrier; counts and unchanged API identity are checked before API stop. Whole main/QA rows must match after drain. No owner work cancellation, PG stop, migration execution or DB restore is present.
6. New API must be healthy, owned and data-preserving before web bootstrap. Anonymous browser login uses no owner session. After20seconds, API/web must be healthy with the same new PID/start times; final protected rows, migration identities and quiet counts must match.
7. Pre-exposure code/config rollback after API stop requires whole main/QA equality and quiet work. It restores only old plists/code/config with ownership/health checks. A web-only drain failure restores old web while old API remains running. Once new web bootstrap is attempted, the conservative exposure latch prevents automatic rollback; divergence/failure preserves data and requires root intervention. No automatic DB restore exists.

No concrete remaining blocker in this operational scope. Receipt-based staging verification is distinct from fresh cutover measurement; only a successful subsequent cutover receipt establishes activation.

## Nonblocking document status note

/tmp/manus-s4d-main-release-runbook.md still says staging is in progress in its opening and open-blocker paragraphs. Actual receipt/package correctly say staging completed and cutover pending. This is stale prose, not a cutover safety defect; update it when root records this review/cutover decision. No product change or stage rerun is required.
