# Independent frozen offline heartbeat provenance review

2026-10-18, GPT-6 Astra. **GO for this exact offline provenance oracle and retained-input read-only replay design. GO for preparation of a separate operational integration package; NO-GO for executing the included candidate as a live continuation or admitting any task under this package.** No package script, decoded writer, DB query, API/E2B/model/provider operation or test was executed by reviewer. Only local file/hash/source inspection and this report write were performed.

Read all ten package files, prior RETAINED-QA-HEARTBEAT-TLS-DIAGNOSTIC-REVIEW.md and dated N1 requirements. Inspected accepted TLS driver and pinned writer as source; reproduced the complete integration diff in memory without executing either. No raw retained prompt/native event/token/decoded writer was printed or saved by this review.

## Exact frozen bytes

Directory `/tmp/manus-s5b-heartbeat-provenance-oracle` is0700; all ten entries are regular non-symlink0600 files. Independently computed hashes:

| File | SHA256 |
| --- | --- |
| REVIEW.md | 4dca625b8c78a3dd9eef3937d320d2c294584bf698291031c6c4fb48a4507ca9 |
| provenance-oracle.cjs | b3a410709ae2a326f8b88a869284282409f634efa70fa99df47bf5ad47a84aba |
| provenance-oracle.test.cjs | 0c88d9d5075e9e378441f44f36ce2143139bc81f7d6dccfaf382852e81f075da |
| replay-observed.cjs | 799d43bc9f6901b3f2a3b6354ba7a64c146e062026cca99500253f65b50af25b |
| offline-replay.json | 5a53c689e39b472ad16abda50f368be40dee16ba93dea68a290494218d1946fa |
| offline-tests.json | cefa0b4533e73ea17cc7e9bcde0e6f0fa6e7263536ad782642002d48790a8d86 |
| integration.patch | 19ed07b61b578635df82a108ca39ae61e4331f85bb3ccca93b55069edf7b6b32 |
| driver-integration-candidate.cjs | 69611bdfe5e64c4937832b777b14b1bc890ce96da3def508b6f48e0112f320db |
| package.json | 0648ec39e79368466ffd6d0a7e4fc109e44edcff5bcd4d1e830817cd7a459b7c |
| binding.json | fb85f15a4a80c6a6e858b8bcd8e8c5db83d64f97f8da5555f2ae70ec712b3047 |

All author/package/binding digest references match actual bytes. Base accepted TLS driver independently hashes3ab2dddf7837395b0ffb6c49c2f76ed97ac894d164744c3076dc127782feeb9b. Applying the supplied unified diff logically reproduces the candidate exactly; no unlisted driver change was found. Pinned MAKE_HEARTBEAT remains identical in base/candidate,2008bytes, SHA207cde71526ad0e3f1a72ad8971fc8af78d6c9f9d677d74666fe9ee6946608d0.

## Oracle safety and discrimination

Source acceptance first requires the expected pinned source hash. Exact source passes as sourceExact=true. Any differing candidate must match exact whole-source d07ec1ca2c4415468150029c91c28e383065fc99936ebd169369ee2beaf48bc9 and identical byte length. It then requires every line except index6 to match, identical raise RuntimeError prefix/suffix, original HeartbeatDirectoryIdentity literal, exactly one character difference with equal length, and changed-literal hash681c83994e5d22512394bb0b413c6ce951193e31fa99ed47ec471e3e668e8c4a. Independent in-memory reconstruction from that literal hash reproduced the expected variant source hash and only line7 differed. No general ignore-strings/normalize-source permission exists; executable changes or another diagnostic edit fail closed.

Command input is bounded4096bytes; expected token matches fixed prefix plus32hex and folder matches the runtime-qualified heartbeat path for that exact token. Only exact direct printf/base64/python pipeline or its exact single-quoted `/bin/bash -c` wrapper is accepted. Full-body equality excludes suffix commands, arguments and alternative interpreters. Base64 is bounded, alphabet/padding checked, re-encoding must match exactly, and fatal UTF-8 plus byte roundtrip rejects malformed encodings. Decoded source is compared/hashes only; no eval, VM, child process, Python execution or executable import of candidate content appears. The returned classification distinguishes exact bytes from the known diagnostic variant.

The test source includes exact/direct and known-variant/wrapped positives and13 negative mutations for permissions/predicate, timing, heartbeat path, imports, appended statement, unrelated literal, expected folder/token, suffix command, decoder and malformed Base64. Independently confirmed each source mutation target exists in the pinned writer, so these are not no-op mutations. Malformed UTF-8 and noncanonical pad bits are additionally rejected by explicit implementation checks; no execution of this test is claimed here. Existing offline-tests/replay receipts report PASS; this review establishes consistency of their frozen bytes and source, not a fresh test run or independent requery of the retained event.

## Replay and output boundary

Replay binds retained DB name manusru_e2e/schema s5a_liveqa_20261015 and exact failed task/event sequence; requires completed user task and command_execution input. It performs only task.findUnique/taskEvent.findFirst projections, derives the unique token/pinned command from the old prompt in memory and applies the oracle. No DB writes, model/provider/E2B call, account reset or new admission exists. It loads the private QA env in memory but does not serialize it. Root must retain that protected authoritative env binding before any separate replay execution; this reviewer did not read env contents or query DB.

The exclusive-create0600 replay receipt stores only classes, booleans, byte count, event sequence and nonsecret source hashes. No prompt/Base64/token/decoded source, session, key or ciphertext fields are written. Success stdout is similarly restricted; catch emits only allowlisted error class or UnknownReplayError, never raw error.message/stack/query. Existing receipt prevents overwrite via flagwx. Replay confirms why the prior exact-token gate refused; it does not show heartbeat progress or successful UI cancellation.

## Offline hard stop and unchanged N1 meaning

Candidate reads local package/binding then checks offlineOnly=true/go=false and unconditionally throws OfflineOnlyNoQaAdmissionUntilSeparatePlan before receipt initialization, QA env, Prisma, network or provenance require. Built-in module loading and local JSON reads before that stop cannot admit a task. No receipt.json exists. Package and binding GO remainfalse, PID fields null, additional admissions0, cumulativeUserTaskCeilingUnchanged12 and actual user attempts9. The module has no self-starting behavior.

Integration changes only Codex marker provenance; OpenCode/Hermes exact-source handling and heartbeat validator/two-read freshness/UI timing/cleanup code remain byte-identical. Codex rejects multiple relevant command events rather than choosing one, and records nativeSourceByteExact=false/knownDiagnosticVariant=true honestly. The old failed Codex N1 and cleanup remain failed evidence. No absent/dead heartbeat conclusion is substituted for the documented fact that no heartbeat read ran.

Dated N1 still requires two safe bounded same-marker reads300–500ms apart, same token/writer and advancing sequence+guest monotonic time, executing same task/SID, actual UI Interrupt within2s from second-read start and original deadline, stable interrupted terminal, zero unexpected web spend and GET404. This oracle replaces only provenance matching; it does not weaken those predicates or overcome same-UID spoofing limits.

## Requirements for the separate integration preparation

The current source is deliberately not a live-ready driver. Two concrete items must be completed and independently reviewed in the **new** operational package:

1. Bind the new oracle as an executable dependency: compare actual oracle bytes against both package oracleSha256 and binding reviewedOracleSha256 **before require**. Current unreachable candidate line45 merely requires the module; stored hash fields alone are not runtime enforcement. Keep this frozen offline candidate/receipts intact; removing its hard stop is not authorized by this GO.
2. Replace inherited old baseline/user7 accounting with a fresh reviewed16tasks/5checks/6completed receipts/spend3/3 and actual cumulative user9. A separate four-task continuation implies user13, not12. The latest dated contract describes that conditional continuation, but this offline package correctly retains12/zero new admissions. Root must bind the new cumulative amendment, remaining1search+1URL, unchanged personal4/preparation0, strict TLS, process/schema ownership, all retained rows and remaining ordered CodexN1→OpenCodeN1→HermesN1→HermesN2 before any live GO. Do not repeat already accepted Codex/OpenCode positives, reset quotas/history or silently grant retries.

No blocker remains for offline oracle acceptance or preparation work. Live integration/admission remains NO-GO until its new exact-byte package, dependency checks, current baseline and independent operational review exist. This report does not add a QA task, execute a candidate, claim N1 success or approve a release.
