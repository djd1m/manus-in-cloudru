# Independent heartbeat operational package review

**SCOPED GO for the exact frozen startup/driver/validator under the reviewed heartbeat contract and five-task ceiling.** No substantive new defect found. Reviewed all package files, complete startup/driver diff against accepted post-approval scripts, new validator/test source and both offline receipts. No scripts/tests/services/DB/network/cloud/model/provider operation was executed by this reviewer; only static inspection/hash extraction and this report write. AGENTS/code-critic, heartbeat plan/contract and project memory applied.

## Exact six-file review set

- start-owned.cjs: `4c608d3ab299e1723355753e6486f8870230a9484c8b77bd7b1255e9b78746e7`
- driver.cjs: `d677144adda2d8fe997bd2c9bd40131ae80b5ccdb69152d88c897656410de5f1`
- heartbeat-validator.cjs: `0724046958245b2b9d404afd6b14b01c12eaa9904b7ad303da56a05379a93f06`
- package.json: `352a78cc0850f917199cba7ec7fbb5ba7a8c2be22a4a58a0df246186a5d52b6e`
- binding.json: `af2b4ee7135f4a952d2b0b9b39a3d7ef7db0c1a0d473ab098ed275879b9bb242`
- offline-tests.json: `16499827ce82c42156b788aaea575e73cb6e6411ae0de125724b47591e5dc212`

Additional reviewed files: validator test374662b32f539da01b4fbbd04a7e8de33b03fa014fb5287fbf428a2e5b3ebc8d; offline-reader receiptcfa1f6cb174a8b82bbb936b0b553d0fed4336131a145cf3bc8612274f251c25f; REVIEW47c90498b21c21128a65ae719184d2e04af34d5ad988754de7ae78b84b5e69af. All hashes independently computed. No startup/admission receipt existed at final read.

## Foreground writer and safe reader

Independently extracted writer2008bytes/SHA207cde71526ad0e3f1a72ad8971fc8af78d6c9f9d677d74666fe9ee6946608d0 and reader1298bytes/SHA7ff3e3d64314439afeb66df8a89d26915088d94765404d7adec07bc1283eab90 from literal source without executing them. Canonical Base64/interpreter-only delivery remains source-hash/round-trip checked and uses safe bounded ASCII arguments; cryptographic128-bit run tokens replace predictable time-derived tokens.

Writer creates a new0700 directory, holds one foreground process, reads its own start ticks only as opaque writer metadata, and publishes≤512byte JSON via exclusive no-follow0600 temporary file, fsync and atomic replace. Nominal150ms cadence and299.8second loop bound are static behavior, not measured guest timings. At most current plus one temporary marker is retained; no accumulating file, daemon or asynchronous write queue is introduced. Slow I/O may lengthen a tick; it cannot falsely prove two progressing samples.

Reader checks directory/file type, no-symlink, mode and current UID; opens no-follow, limits actual bytes and verifies run token. Host validator requires exact envelope/field sets, fixed version/hold kind, typed bounded sequence/time/writer fields and expected token. Two samples must preserve writer metadata and strictly increase both sequence and guest monotonic time. No cross-channel PID/executable identity or host-versus-guest clock comparison remains. Safe diagnostic output contains only enumerated stage/class, bounded errno, exit/byte counts; marker/token/raw output is not persisted by the diagnostic projection.

## Causality and deadlines

Native command provenance still checks expected runtime terminal tool, exact encoded source/unique folder/token/decoder where started events are emitted. No observed completed hold result is allowed before interrupt. OpenCode's missing started event is explicitly reported, not fabricated; same-task private marker progress under the fixed trusted command supplies the previously accepted limited witness. Native IDs remain observed-only and markerNativePairClaim=false. Same-UID spoofing/executable attestation are explicitly excluded.

After UI is ready, driver obtains a new first sample, waits350ms, verifies the host wrapper gap is within300–500ms, and reads the same marker again. Freshness starts BEFORE the second read wrapper, including its rawGET/readback work, so delay consumes rather than extends the2second UI-dispatch allowance. Actual guest sampling instants are not separately timestamped on the host; the recorded gap is the bounded host gap between read operations. Task executing, same SID/start/endAt and product/120second cutoff are checked. The request event proves actual UI Interrupt dispatch within the bound; terminal interrupted, stated2second stability window, reviewed revoke path and ownedGET404 remain separate mandatory outcomes. Cleanup interrupts after failure are not accepted as N1.

## Offline evidence

Read actual heartbeat-validator.test.cjs: valid progress plus static/replay/equal-time/writer/token/shape/malformed/oversized rejection, host-gap edges and freshness/product-deadline checks. Receipts bind current driver/startup/validator/writer/reader hashes and report16focused assertions, Python AST checks and5local reader cases (regular, malformed, token mismatch, oversized, symlink). No writer guest execution is claimed. The Python reader-case runner itself is not included among these package files, so its outcomes are producer-recorded evidence rather than independently rerun cases here. New helper is hash-checked before import; these local checks cannot substitute for real native cancellation.

## Preserved source/history/budget

Candidate HEAD observed ab53de3e30dc93a43d040b782fe165da609e2e7c; product/SDK/audit and previous Next byte-manifest bindings remain the accepted post-approval ones. Startup retains all earlier immutable receipts and requires the Codex positive accepted plus later cancellation failed,14historical tasks/5checks/4completed receipts/spend2/2, all11previous ownedSID404 and old groups gone. Accepted Codex report/audit/task are not rerun or rewritten. Fresh detailed history/settings/defaults/FM/migration/main/reconciliation checks precede and follow startup; only new owned API/UI groups are started with private strictTLS QA config and existing9Ggu build.

Sequence is exactly OpenCode positive→Codex cancel→OpenCode cancel→Hermes cancel→Hermes positive. Generic admission/cancellation sums now start at2/2/4receipts. Existing positive ordinals correctly expect OpenCode2/2before→3/3after and Hermes3/3before→4/4after. Thus all cancellations remain web-bound at3/4, with zero task-managed calls/receipts/spend required. Five local users+7historical=12cumulative; personal4/preparation0, only2search+2URL remain. Full success19tasks/5checks/8receipts/spend4/4; early-stop retains actual owned rows/charges and failure evidence. No replacement/refund or extra account is introduced.

Positive same-task audit/operator-copy/model-report/UI/provider/cleanup oracles are inherited unchanged. The stale catalogue evidence boolean is now derived from actual captured task-local audit and required true, correcting future reporting without rewriting prior receipts. Unknown POST reconciliation, bounded owned cleanup, final conservation and retaining API on unresolved cleanup are unchanged.

## Root gates and verdict limit

At final read sourceReviewGo, productHashReviewGo, reuseQaBuildApproved, startupGo and go are all false; apiPid/webPid null. Root must explicitly set accepted source/product/reuse bindings, separately enable startup, bind actual newly owned PID/start identities from its receipt, and only then enable admissions. Script/hash/source drift requires review; binding hash will naturally change when these approved flags/PIDs are populated and must be retained as execution provenance. Never execute using this review's frozen false/null binding as if it were runtime authorization.

This GO covers bounded operational design only. It does not claim heartbeat N1 success, remaining OpenCode/Hermes N2, final fleet acceptance, docsrecord or release activation. Any failure/unknown still stops; the existing Codex N2 remains scoped actual evidence.
