# Independent startup-binding review: executable r4

2026-10-18. **NO-GO for startup of exact r4.** Earlier source/package GO does not establish startup compatibility. No live startup, DB/HTTP/E2B/provider operation or package/product modification performed. dz recall consulted. This note records a newly identified blocker without rewriting earlier evidence.

Exact package SHA256 3e268d1607e63427a0718055c1b523889e5f926be56608463edec8761875ad0f; binding e677d8378f9619ad758223323f7ff424f7f26422f5218b0996cc9c51369a331c; startup b7874d67da48fbb624aa0fb260fbb8b84b122800bf93dc2d7ece787e71643cf3. These reproduce the r4 reviewed identities.

## Blocking contradiction

`start-owned.cjs` prestart rejects every historicalReceiptFiles path outside `/tmp/`. Actual binding entries 3–8 are the six immutable keyless receipts under the repository's features/mcp-web-access/s5b directory. All nine historical hashes match, but those six paths necessarily fail HistoricalReceiptChanged before DB creation or service spawn. Offline-check verifies denial at the early closed gates; it does not exercise this later exact-binding prestart branch, so its PASS does not contradict this finding.

Changing the six paths to copies in `/tmp` is not a binding-only remedy: archive-conservation.cjs lines55–58 and78–80 require the exact historical input array from the immutable executed archive binding and manifest. Relocation would fail ArchiveExecutedInputMismatch or ArchiveHistoricalInputMismatch. Do not rewrite the accepted archive.

Minimal repair: a new operational package revision permitting the nine exact archived receipt paths, while retaining byte hashes and immutable archive-input equality. Exercise the actual new path validator or source-extracted prestart block against all nine real bindings. Negative cases should cover an unrelated path, traversal, symlink and altered bytes/hash; archive tests must still reject a relocated input array. This is an operational startup-source repair, not a reason to change product code.

## Reproduced offline identities

Pure loadBaseline succeeds with accepted projection b9e62ed97d58eb2d56cdd9da30787baad4784e725a140f9bbc20b23dd496dd49. It checks metadata receipt/review, archive manifest/projection/executed input binding and comparator receipt/review. Historical last-four continuity remains false. All selected source/dist and module-dependency hashes match. Full installed dependency-tree fingerprint matches. QA Next full tree matches 8a2f71ed0015b50091b2446f525bfadc7249fb8089f3b303233403b0a2ecb9c1 and BUILD_ID 3m4s5eEEpP8zdG_MmQfeu. No r4 startup receipt exists.

Public image metadata establishes expected on-disk wrapper/CLI/interpreter hashes only; actual wrapper execution remains a task witness obligation. The separate old r3 Docker UNKNOWN outcome is not settled by successful r5 metadata cleanup. Next build review establishes artifact identity and QA routing, not authenticated running UI behavior.

## Minimal distinct execution gates after repair

1. Independently review exact new source/package and exact startup-only binding delta. Keep admissionsGo=false, newAdmissionsAuthorized=0, null startup PIDs/receipt hash, and freshReadyGo=false. Do not set freshBaselineGo=true from the prior comparator. Source/package GO alone grants neither startup nor task admission.
2. Before startup recheck pinned source/dist, installed dependencies, Next tree/BUILD_ID, QA origin, private config/qualified asset, exact historical inputs and accepted archive. Keep main and QA target validation and strict TLS. Recheck free QA ports and absence of a previous startup receipt/log collision.
3. Execute the reviewed startup path's fresh retained rows/settings/migrations/session/main-account checks and 27 exact owned SID404 checks. Immediately before API spawn, obtain fresh bounded READ ONLY QA/main projection equality with the immutable accepted archive. A mismatch stops; never rebase expected bytes.
4. After API/UI health, prove listener/cwd/PID/start-time/group ownership, complete original post-start reconciliation readback and obtain the second fresh archive equality. Startup status is READY_FOR_ADMISSIONS_REVIEW, not task admission. Failure requires owned cleanup with unknown cleanup preserved explicitly.
5. Independently review actual startup receipt and current runtime/API readiness before a separate admission binding. Keep current personal readiness, one POST limit, actual managed receipts/results, wrapper witness, audit/UI byte equality, cited report and cleanup as later task gates.

The database comparisons are point-in-time and do not lock out other actors. Original prestart Prisma reads also have no overall startup deadline; bounded archive reads and health checks do not imply that the whole launcher has one. Treat a hanging preflight as unknown and do not start a second attempt blindly. No extra paid or preparation operation is justified by this review.
