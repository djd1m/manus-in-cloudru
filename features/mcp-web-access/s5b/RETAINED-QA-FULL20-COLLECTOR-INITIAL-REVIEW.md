# Independent review: full20 archival collector initial package

2026-10-18, Astra. **SOURCE NO-GO pending readback/size-bound fixes. No actual DB/network read GO.** Immutable input/evidence separation and privacy projection are otherwise appropriately scoped.

Matched exact hashes: packageae693fddd681d45b3212a3fc5a4e0a42cfad2a7b233f64b21f58d2bac2129c19; bindinga5495fc71d96a0fcb0a203a55ccc51151291a2907e37dbe6e99a8ff58b44ac52; archive202d02eb0a25449002d2787d22c00374bb2c8dc63ffefdcb569f4d3f69f3cbde; collector5af8e21c2f0be6b2f6f3d924813a68dddabfe21c21ff09a13f93b32ae99928d6; projection4569b24bdfd6346d027e2cab70c13d99f3e60b12189a3d10ba5e3dc36cd91978; offline receipt7c2e169642c340dd954930607dff1457503d4eadb942c76cc438eb7060f4d0b1.

Independently ran complete offline-check: exit0/PASS. Additional exact-helper mocks reproduced findings1/2 below. No actual DB/HTTP/E2B/provider/service action occurred; only this report written. dz recall consulted.

## P1 ARCH-1 — authenticated control GET follows redirects and accepts foreign404

`readonly-io.cjs:97–100` sends X-API-Key with default fetch redirect-follow behavior, validates only the originally constructed URL and then checks status404. It does not prohibit redirects or validate the actual response URL. A control redirect can forward the custom credential header outside the pinned origin and make an unrelated404 count as owned sandbox absence.

Independent exact helper test returned a mocked redirected=true, foreign-origin response with404; directGet404 counted it as success and supplied no redirect policy. Repair: redirect manual/error before sending any follow-up request, reject3xx/redirected/mismatched response origin/path, retain only safe failure enums. Test302→foreign404, same-origin redirect, malformed/empty response URL as applicable, explicit correct404 and no credential forwarding. No remote probe is required.

## P2 ARCH-2 — last response can be accepted after absolute readback cutoff

The helper checks its90s deadline before each request but not after await. The final response can arrive late and still return a successful total. Independent fake-clock test advanced now to90001ms inside the sole fetch and returned404; the helper accepted it. A timeout signal is not a substitute for post-await acceptance checking.

Repair: recheck original absolute cutoff after each response and before counting/returning success; late/aborted/unknown responses must stop. Test a final late404 and event-loop/transport delay, not only a next-iteration deadline. Preserve the fixed total window and no retries.

## P2 ARCH-3 — row limits are post-fetch checks, not bounded database reads

`collector.cjs:15–67` findMany calls have no take/limit, and snapshot scalar SQL has no LIMIT. ProjectionReadSizeBound is checked only after all rows are materialized. A drifted/populated QA schema can transfer arbitrarily many event/artifact/task rows before the intended64/16/32/50000/1000 limits refuse it; statement_timeout bounds time, not memory/row count.

Add deterministic cap+1 limits to every list query and the static SQL, then reject overflow without accepting truncated data. Keep exact expected counts/ID union and repeatable-read semantics. Test that Prisma arguments and SQL actually bound rows, and cap+1 overflow fails. Do not paginate indefinitely or rebase expected totals. Aggregates/counts need not materialize rows.

## Verified positive boundaries

The artifact Prisma select is exactly id/taskId/size/createdAt; no path/name/content is read. Event select omits data; task select omits executionSnapshot. Static SQL projects only approved JSON scalar identifiers. FM ciphertext/nonce/tag remain in PostgreSQL, with boolean presence only returned. Session count does not read session tokens. Provider arguments/outcomes/payloads are absent. Safe output hashes only canonical projected metadata, not hidden content.

Each observation performs separate QA and main RepeatableRead transactions with SET TRANSACTION READ ONLY before SELECT,15000ms statement timeout/20000ms idle timeout,25000ms transaction timeout. Two observations are1500ms apart and canonical safe bytes/hashes must match; a rejected read prevents subsequent dependent work. This is not a cross-database atomic transaction, but equal repeated QA/main projections form the explicitly bounded current observation claim.

Evaluator binds immutable16 IDs/available event-artifact counts and checks/receipts/settings/FM/migrations plus last-four IDs/runtime/known outcomes. Newly observed last-four metadata is not claimed historically unchanged.20/5/6, spend3/3, caps4/4, schema open/quiescence0, session/main invariants and safe row count consistency are checked. ActualRuntimeApiReadinessStillPending=true correctly prevents the baseline from masquerading as live readiness validation.

Historical SID inventory is derived from exact fixed receipt origins plus current task sandbox IDs and compared to the bound inventory; arbitrary URLs/paths cannot be supplied as SID targets. The redirect gap above must close before any credentialed readback. No baseline is written as successful until both projections and readback pass; failures retain no synthetic historical proof.

Null expectedControlOrigin/asset/selector/main DB targets and reviewed hash flags remain deliberate binding blockers. Exact source/dependency/build tests passed offline but are not actual DB baseline/readiness/SID404 evidence. Preserve this frozen package and issue a new revision with corrected hashes/tests; do not enable its GO flags.
