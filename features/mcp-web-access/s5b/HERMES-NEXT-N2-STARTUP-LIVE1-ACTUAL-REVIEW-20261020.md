# Independent actual live1 startup and policy review

2026-10-20 Moscow. **Scoped actual startup/policy GO for subsequent admission preparation only. Admission remains NO-GO until separately reviewed.** Preserve the running owned QA services; no unsafe ownership or conservation result was identified. Reviewer did not start/stop services, query DB, invoke runtime-settings, E2B or providers, or create a task. Local inspection plus four bounded health/login GETs only, after dz recall.

Private live1 outputs independently verified current-owner regular/nonlink0600:

| Output | SHA256 | Bytes |
|---|---|---|
| startup-intent.json |660eabd091279abba2ce5a589f30be3ff2bf498c84857fad3c1fdf726f45db62|272|
| startup-receipt.json |099d75a268d4a3cfe87fa090a80b36fb10d8bb481238f743aaa5410da0f8e30b|3777|

Directory: `/tmp/manus-s5b-hermes-n2-startup-binding-live1-20261020`. Intent/receipt operationId agrees; intent pins exact pre-b7565a… and post-dab1489… and startupOnly:true. Receipt status READY_FOR_INDEPENDENT_STARTUP_REVIEW, accepted:false is retained. Its go:false field is the source's deliberately non-authorizing receipt field, not proof the executed private binding was closed. Root reports the single authorized invocation exited0 with no retry; reviewer inspected the prior reviewed live1 binding and all input/source hashes unchanged, without disclosing private binding/config digests.

Operational source remains reviewed MR18 **0c90730ab1319c1f5fc439abe2ecab62b78adb3e**; product candidate413552ee…/tree54ad2ff…. Receipt startedAt **2026-10-19T23:10:00.935Z**, i.e.02:10 on2026-10-20 Moscow. It binds accepted artifacts and preserved full21/R8C lineage, including historicalLast4EventArtifactContinuityProven:false.

## Independently observed current process/build/health evidence

- API **87319**, PGID87319, saved start-time identity matches current capture; only member/listener87319, port4234, cwd equals canonical candidate root.
- UI **87355**, PGID87355, saved start-time identity matches current capture; only member/listener87355, port3234, cwd equals canonical candidate apps/web. Parent reparenting does not invalidate the retained PID/start-time/PGID identity.
- Fresh direct bounded GETs returned exact200, no redirect, for QA API health, QA UI login, main API health and main UI login. No authenticated settings route was invoked. These requests establish current health only, not Hermes readiness.
- Original r9 Next122files/38directories remain conserved. Exact receipt supplement digest **e26e2bbf94d2e4f926d4d41557e5eb0bed021f4548f12a50c8a5c71088d3e367** matches its entries and disk; additions are exactly login.html/login.meta/login.rsc plus four route-cache directories. No arbitrary cache exemption. Reviewer checked hashes/metadata without outputting cache content.

## Policy/conservation evidence and limits

Successful reviewed startup code requires two READ ONLY QA/main prestate observations, then one QA/main poststate observation: six bounded READ ONLY transactions in the normal path, each with same-transaction DB/schema identity. Receipt prestate is exactb7565a… with22tasks/5checks/8receipts/spend4/4/active0/open0/caps4/4. Observed poststate is exactdab1489… with the same history/counts/spend and only the approved same-account revision/caps5/5 overlay. No raw new projection bytes are separately retained in this receipt; equality is supported by the successful exact-source execution and byte-comparison gates.

Root additionally reports two fresh post-policy observations via four READ ONLY transactions both matched dab1489…, active/open0. Reviewer did not repeat DB reads or independently reconstruct those extra observation records; they are supporting operator evidence, distinct from the receipt inspection and current process/health checks above. Main conservation covers only its approved policy/receipt projection, not every table.

taskPosts:0/providerCalls:0 are code-derived counters, not external traffic-meter proof. The successful conservation result supports no new managed receipts/spend/tasks during this observed startup. API source can run reconciliation, and caught/logged errors would not alone make health fail; exact empty prestate and poststate comparisons are the relevant evidence here. This remains credential-bearing product startup, not proof of network isolation or global absence of concurrent effects. ownedShutdown:NOT_STARTED is appropriate because the owned services remain running; it is not cleanup confirmation.

## Separate admission gates remain

Bind this immutable actual startup receipt/new PID identities and exact policy poststate into a new reviewed admission package. Fresh owned runtime readiness, authorized mutating-capable runtime-settings read with subsequent safe equality if used, current known28SID/orphan evidence as scoped, same-task witness observer, authenticated source/report/audit UI acceptance, one POST/no retry and one-search/one-fetch residual allowance still require separate concrete review. Old4/4spend and all22historical tasks remain immutable. No remaining original R8C evidence gap is waived by successful startup. Any later drift/unknown ownership stops admission; do not relaunch or rebase automatically.
