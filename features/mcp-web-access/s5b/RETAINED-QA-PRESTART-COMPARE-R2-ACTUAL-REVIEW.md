# Independent actual review: pre-start comparison r2

2026-10-18, Astra. **GO to use this actual comparison as observed pre-start conservation evidence only. NOT startup/admission GO.** No fresh DB/HTTP/service/E2B/provider operation by reviewer.

Actual compare receipt SHA256 **17a7fc795ac6e0750b86d23b0d4b19759acc1d73f7c032bc9a079ef535807f79**,733bytes, regular0600. execution.log is empty0600. Executed package SHA2eb0992e0512045d1a6ea2ba305f4d9443cf6ab409c99ae495b7fe775a327f42; binding3ebef2823c823139626b57d283810eba967fc56a76fb981bdf83170f8defed14. Reversing only package.go and binding.go/reviewedPackageSha256 exactly reconstructs reviewed package7fd99f… and pre-execution binding9adcb0…. compare.cjs remains d0cbd765f3110e8724c25bf30905cc4536f03b6982d793c16e37efc5255b52da. No hidden executable change observed.

Archive package, manifestfd87c289…, projectionb9e62ed97d58eb2d56cdd9da30787baad4784e725a140f9bbc20b23dd496dd49 and actual archive-reviewf1328caf… all still match the independently bound references. Private archive evidence is0600; the separate nonsensitive review Markdown is0644. The comparator does not replace the original baseline or mark its historical pending-review field accepted.

## Actual result

Receipt READ_ONLY_PRESTART_COMPARE_PASS, started13:14:39.757Z. Summary READ_ONLY_PRESTART_BASELINE_EQUAL records the exact archive projection hash,20tasks/5checks/6receipts, historicalLast4EventArtifactContinuityProven=false. Two read-only DB transactions correspond to one current QA/main round;29 GETs correspond to two main health checks plus27 bound owned-SID404. QA ports off, main ports alive/health200, actualApiReadinessAfterStartupStillRequired=true. DB writes/service starts/E2B creates/provider calls0; no secret/raw payload appears in the receipt/log.

Reviewed executed code requires fresh current safe canonical bytes equal archived bytes/hash before this PASS, so the projection's account/spend3/3/caps4/4, open/quiescence0, main policy/zero spend, FM generation/settings and migrations are conserved at the observation. The current projection is not separately stored: this conclusion rests on exact source-bound comparison execution, not a second raw snapshot file this reviewer independently re-read. No hidden payload equality or global concurrent-actor audit is claimed.

Historical SID404 evidence is aggregate/source-bound: exact prior inventory, pinned control origin, manual redirects, exact response URL and post-await cutoff must pass for count27. Individual responses are deliberately not retained. This review did not independently make those live GETs. Metadata-only READ ONLY semantics remain as previously reviewed, with no session/credential/event-data/artifact-content projection.

## Freshness boundary

This is a point-in-time pre-start observation, not a reservation or lock preventing later changes. Receipt stores start time but no explicit completion timestamp; do not invent a precise completion time or validity TTL. Use its start time conservatively when assessing age.

If startup proceeds only after further package changes/review, a material delay, any task/config/readiness/service activity, changed source/build/dependency/asset or uncertain concurrent change, obtain a fresh read-only comparison to the **same accepted archive**, preserving this receipt under its immutable path. Never overwrite it or rebase the archive to make a changed state pass. Source-defined startup preflight must still recheck protected rows immediately before launch and compare after startup reconciliation.

Separate reviewed startup binding/ownership and actual post-start API readiness are still required. This PASS does not authorize a task, check, provider unit or startup mutation, and does not prove historical last-four continuity. Only this note written; dz recall consulted.
