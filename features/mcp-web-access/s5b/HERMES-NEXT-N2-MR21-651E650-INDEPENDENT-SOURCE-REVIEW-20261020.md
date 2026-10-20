# Independent MR21 pending-audit/conservation review

2026-10-20. **Scoped source GO for `651e650ce9cbd9a34ea4867eeeda5b0666464211`; no blocking findings.** Independent Astra reviewer, separate from Autopilot Sol. Reviewed clean detached `/tmp/cloudru-manus-s5b-audit-mr21-review`, exact diff from main89f251, against the amended pending-audit implementer brief. dz recall and code-critic principles applied. Tests are the parent's separate responsibility; reviewer performed no test, DB, browser, E2B or provider execution and no product edits.

Scope is six QA-harness/docs files: driver/classifier, conservation helper, their tests and two package documents. Whitespace diff check passes. No product audit producer, window constants, provider allowance, operational binding or accepted evidence snapshot changes.

## God-object/security/architecture/anti-pattern checks

No findings. Existing bounded classifier/observer and conservation helper are extended rather than duplicated. Pending parsing uses the existing Buffer/size/JSON checks, then exact own-key inventory/version/scope/state/empty-array shape; JSON arrays/primitives cannot satisfy that envelope. Failure/extra/nonempty-record fields do not qualify. Unusable remains strict failure, with no arbitrary producer failure string logged.

Complete validation remains equivalent to the previous strict path: exact envelope, ordered two records, status/jsonrpc/IDs, protocol2025-11-25, server/catalogue/schema and expected result digest. The new return tag distinguishes pending/complete without bypassing any complete predicate. Malformed or foreign complete cannot become waiting evidence.

## Lifecycle, budgets and evidence

Valid pending marks the existing AuditWindow pending state and records only safeSummary fields. It never assigns original/copy or dispatches the sealed reread/copy operations. The continue returns to the original gate/cadence; the12-probe witness limit is explicitly checked before this continue, so it is not skipped. Missing and not-executing states also gain bounded summaries. The existing window, original task deadline,40poll/40read/81handle caps and operation reservations remain unchanged; shared handle consumption can still stop before the maximum poll count.

Validated complete still requires unchanged second bytes, copy and equality. Complete→pending on the seal reread refuses. A summary lastState complete denotes parsed complete bytes, not accepted copy or overall N2: accepted audit data is recorded only after copy equality, and any subsequent refusal still fails the driver. Receipt patches contain only fixed state/counter/timing fields from safeSummary; no audit body, arbitrary failure field or new identifier leak is introduced. The latest summary is retained, not an append-only history of every state transition; no stronger trace claim should be made.

## Conservation contract

The before-user count is derived from the pinned before projection; after must contain exactly one more user row. The new owned task explicitly requires purpose user. Exact22→23 tasks,5checks,8→10receipts, historical task/event/artifact/receipt/settings/FM/migrations/main/account equality, ownership/completion/cleanup, settled activity and one search/one fetch/spend5/5 checks are preserved. Reclassifying an old validation row to hide a wrong-purpose new task fails historical equality. No new baseline or paid-task authorization is created.

## Test quality and edge cases

New tests exercise the real driver/classifier with synthetic clock and IO boundaries. Missing→pending→pending→complete verifies cadence, reads/copy counts, final digest and safe counters; earlier-product-deadline and120second exhaustion prove no copying while pending. Exact-shape mutations, malformed/oversized bytes and unusable refuse on first read. Complete→pending refuses before copy; foreign protocol/catalogue/ID/result changes retain strict failure. Updated17→18 fixtures reproduce the actual stored-purpose distribution and fail the old hardcoded predicate. Wrong/missing new purpose and compensating old-purpose mutation are explicitly negative; prior receipt/history/active/main negatives remain.

These fixtures appropriately avoid live dependencies, but do not prove runtime transport or full N2. Pre-existing fixture product identity/UI adapters are synthetic; the risk variables changed by this MR—pending classification, loop and conservation—are not mocked away.

Nonblocking coverage suggestions: add pending plus repeated unavailable witness to exercise the duplicated12-probe exit, and a shared-handle exhaustion case before the next dispatch when witness consumes more than one operation. A second valid before-purpose distribution would further protect the relational count rule; current17→18 coverage alone would not reject a future hardcode17/18 regression. Current implementation is relational and source inspection finds no defect in these paths.

## Documentation, delivery and skipped checks

New docs describe pending as waiting only and separate stored user-row counts from the historical attempt-counter convention. They make no new live success, allowance reset or acceptance claim. Existing package language about unobserved live paths is package scope, not a replacement for retained actual operational reports. Actual r3b early audit cause remains UNKNOWN because its observed original bytes were not retained; this source fix does not establish it retrospectively. The final-conservation defect is a distinct later verifier blocker.

Parent must run focused and applicable QA-harness suites plus docs:check on this exact SHA and report those results separately. Changed source hashes invalidate old operational source maps; no old positive binding may silently consume this revision. No live rerun, paid retry, baseline rebase, N2 acceptance or release GO follows from source approval. Remote CI and actual-input/live runtime behavior were not checked in this source-only review.

## Parent-observed validation received after source review

Root reports exact651e650 Mac checks: Node QA suite154/154 PASS in6.75s; docs:check PASS14feature snapshots/80acceptance IDs; diff check PASS. The unchanged Python witness race fixture initially failed with process_cardinality instead of expected observation_bound, then passed on an immediate isolated rerun. Autopilot also reported its witness pass. Record this as an intermittent non-target witness test, **not deterministic all-green validation**; neither failure nor retry is hidden by this source verdict.

Root additionally reports READ ONLY actual-data regression at02:25:53Z: MR21 finalConservation accepts the exact pinned before/current after projections with17→18 stored user rows,23tasks/5checks/10receipts/spend5/5 and no active work, whereas old main rejects the same state. The private diagnostic receipt is retained under the r3b directory. This is root-observed verification of the count fix on retained data, not reviewer-executed IO and not repair of the historical earlier audit refusal. It supplies no new witness/audit evidence or N2 acceptance.
