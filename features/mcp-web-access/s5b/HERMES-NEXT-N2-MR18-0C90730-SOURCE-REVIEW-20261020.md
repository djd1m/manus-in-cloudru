# MR18 revised startup-only source review

2026-10-20. Exact clean operational HEAD **0c90730ab1319c1f5fc439abe2ecab62b78adb3e**, `/tmp/cloudru-manus-s5b-startup-mr18-review`. **Scoped source GO for preparing a private binding and an offline pre-effect sentinel check. No live execution GO.** No remaining source blocker identified for that preparation scope. Prior df07d47 NO-GO is preserved. dz recall consulted; source/diff/tests inspected and actual artifact verifier run without DB/network/service operations. Root reports69/69offline tests and docs:check PASS; reviewer did not rerun the suite.

| Executable | SHA256 |
|---|---|
| startup-v1.mjs |bf35fe211f6eb6f970ed250e48c10488f4244ff3365899264ee24940212a8003|
| startup-runtime.mjs |ed980dabf73cf115cea0dea14402b51fc218edf4265865a262911449caae6bfe|
| startup-trees.mjs |92dcdab120059874a6313b00571d62d185840dfa8ff0bfeaa9982d1f0f9ff48c|
| startup-v1-check.mjs |a5daf2006b572c43462814270815ecbce8b1c52e10ad703b5d8837104f88cd7e|

## Prior findings closed in source

- Selected-source and workspace roots now canonicalize aliases while rejecting leaf/root symlinks and actual outside paths. New alias-positive and escape-negative tests address the prior macOS failure without a TMPDIR workaround.
- loadInputs pins the transitive readonly-binding.mjs digest as well as V2 and copied helper modules. Runtime injection for a mutated helper is tested to refuse before private reads/DB/spawn. External execution review still must freeze/check all source bytes before Node imports them.
- Child error listener is attached synchronously in spawn, before handle return and before later identity/FD cleanup. An EventEmitter negative exercises early error capture. Child handle/PID retention remains before the fallible identity operation.
- Child unref occurs only after durable READY receipt; both handles are checked for unref support first. Failure paths retain cleanup and do not unref. Tests check ordering, successful handoff and failures. An unref failure still enters failure observation/cleanup rather than falsely completing.
- Health reads now reject late response success and the outer health loop checks elapsed time/child exit again after await and ownership work. These are acceptance deadlines, not a hard scheduler wall-clock bound: one request still uses up to3seconds rather than the exact remaining outer budget, and bounded process probes may finish after the nominal30seconds. Late success is refused; no requirement to solve this with additional retries.
- validateTransition's merged member identity is retained during health and cleanup and copied to the final READY receipt. This preserves evidence for descendants later seen without a leader.
- Config rejects all DOTENV_CONFIG_ prefixed keys and named Node/Prisma override classes before key read. API dotenv routing is set by the driver; UI still receives only the four public variables.
- Root and apps/web env-file guards run during artifact verification and again immediately before UI spawn. The latter failure after API startup takes the existing policy-observation/owned-cleanup path; it is tested.

## Actual local artifact check and cleanup context

Reviewer independently ran verifyArtifacts on the actual private source/build/API/workspace/descriptor inputs: **PASS**, candidate413552ee3ed6e6ba51668d6c83e59fa360438fee/tree54ad2ff68b10e027bf754ce7a292a41bb46965dd; Next treefad6cd68…, API treef8f8e01d…, workspace treeac508584…. This includes selected source/module checks, full dependency fingerprint, current full trees and UI env-source guard. Candidate tracked source remains clean and root.env is absent.

Root reports the first corrected verifier run properly refused UiEnvSourcePresent because the earlier build's ignored root.env remained. Root verified it was its synthetic DB55432/web0/dummy-credential build file with no E2B/TinyFish, then removed only that owned ignored file; the subsequent full check passed. Reviewer did not inspect/delete that file or independently reconstruct its earlier contents. Removal is not product source change, DB cleanup or startup evidence. Root's checkConfig/lineage/port checks are separate reported evidence; no such network/port check was repeated here.

## Next binding and remaining execution gates

Prepare a new private binding from these exact source digests, exact accepted manifests/reference/overlay/descriptor, the reviewed keybound config and private independent review. Preserve all historical receipts and prior failed drafts. Full config/binding values stay private; no published secret-derived env hash. Use unique private absent intent/receipt/log paths and exact QA/main target slots. A concrete binding review must verify every input's bytes/mode/owner, new config content/credential-file identity, clean effective operator environment and frozen candidate/runtime closure.

Offline sentinel must stop before real port HTTP, Prisma construction/queries, intent/receipt writes and process spawn. Use real pure input/config/lineage/artifact adapters and injected aborting side-effect adapters with counters; do not call the startup CLI or allow injected observation success to stand in for fresh DB evidence. Its result permits reviewing the actual binding, not running it.

Actual startup remains a separately authorized mutation-capable operation: syncWebPolicy may persist5/5 before listen, and startup reconciliation exists. It needs fresh exact22 prestate, empty eligible work, policy-only poststate conservation, main-health/QA-off and new owned-process evidence, plus safe failure cleanup/UNKNOWN handling. No rollback/retry. This code intentionally performs no28SID control inventory and claims no current orphan absence; later admission must establish its required absence evidence separately. UI cache supplement is captured under a narrow login-only rule and still requires actual review. Tests and pure tree verification do not prove current runtime health, zero egress, Hermes readiness or N2 acceptance.
