# Independent AP-1 deadline repair review

2026-10-18, GPT-6 Astra. **GO for future operational integration preparation of this exact revised observer; AP-1 is closed by source review and materially improved offline test design. NO live/admission/paid acceptance GO.** Future product SHA/digest and separately reviewed one-task package remain required. No package, test, decoded source, DB/API/SDK or resource operation was executed by reviewer; only local source/hash comparisons and this report.

## Frozen identity

Actual hashes match package/binding/receipt references:

| Artifact | SHA256 |
| --- | --- |
| audit-window.cjs | 5448c715cd94fcfa90b6b9f451ca71ab7d9ac1e49b44a4c6d382a340abc663f6 |
| driver-candidate.cjs | 932ad3016665b94c59b7dcbb8ea3f67544e923c7a343860a0a269422a1d21789 |
| focused-diff.patch | 33e7b2db7c4c15ef518f9cadd61b2767124b9ea104c150ad7cd16443f3592461 |
| package.json | 7c0aa8a01d6d275635efdf7cf705d2345242d0a78d6717334f3f92fb89909ddf |
| binding.json | 7daa44972de8c85ba39ac0f3f4bbea5f9e573394f0fb77789305bccd9909994d |
| offline-tests.json | d54f79ee14905f5c8cd76c6ab6bb2fb8eb5dc9cd582094e6c0ab2ec60ccf10aa |
| audit-integration.test.cjs | f8e6009c77bdd3e7644c79e29a8a5fdfc46a0b1efd2c74674796c6b2dc1e3015 |
| audit-helper-deadline.test.cjs | d866a4fa4905c8114798efa42b053b83485ba66c180a24e0840992ffedd11193 |
| audit-window.test.cjs | 2b4dc0c8802af84ae10eb19cc91673d1fe6b8854c47fbd9916a16b240a29ce2e |

Full diff independently reconstructed exactly from accepted driver67a36a534e352764b2faf9706e77fb2cf63e2ee4297969efd264548f5ecca068. All referenced file hashes match. DISCOVER_TASK_AUDIT, validateTaskAudit and COPY_TASK_AUDIT slices independently remain byte-identical to accepted source. Candidate still hardstops before receipt initialization/DB use; no receipt.json exists, GO=false/offlineOnly=true/runnable=false, future source and Hermes digestnull.

## AP-1 correction and precise limits

AuditWindow still fixes admissionCutoff=admittedAt+120000 and only clamps earlier finite product deadlines.3s cadence/max40polls,40original reads/81owned handle operations remain unchanged. It now exposes remainingMs, rejecting expired windows before transport.

Initial capture task read is logically bounded by original admission cutoff; once its product deadline is known, the window is clamped. Each subsequent task read, constructed-handle task/control read, pre/post operation task/control read receives the current absolute cutoff. rawOwnedDetail also intersects with the task row's current product deadline. Its AbortSignal timeout is min8000/remaining and stays attached to the fetch body reader; after reading it rechecks the same bound. Expired calls refuse before fetch. No CONNECT or sandbox lifetime extension is added.

The SDK operation callback receives effectiveDeadline only after pre-control. It clamps the policy again and computes fresh remainingMs; commands use min5000/remaining for both execution/request timeout, file reads use min5000/remaining request timeout. Post-control uses the same cutoff and any newly observed earlier product deadline. Thus the previous fixed-budget117s→past120s continuation is removed at each suboperation boundary; late returned data cannot publish success. No new deadline is computed from a later poll or operation completion.

Prisma task reads use a bounded Promise race plus post-read deadline check. The actual read-only query may still be in flight after timeout; this is explicitly stated and is not physical DB cancellation evidence. On timeout the awaiting operation unwinds; no subsequent control/SDK work or acceptance occurs. Timers/SDK aborts retain their normal event-loop/transport semantics, not a claim of zero-latency remote cancellation. The finite private observer does not change guest product deadlines or provider billing behavior.

Optional helper parameters preserve existing call sites. Helpers now also intersect control work with an observed task product deadline, a conservative refusal rather than broader authority. The later integrated operational package must still be checked in its complete context; this isolated review does not certify a new N1/N2 run.

## Test discrimination and unchanged safety

Reviewed test source, not executed it. Existing extracted-function tests retain positive complete60/90, pending120, product75, terminal18, malformed envelope, transport failure, wrong exact two-tool catalog and changed postseal bytes. New integration fixtures invoke the actual capture callback operation and inspect passed SDK request timeouts; they advance fake time across body/pre/post latency, assert cutoff120 or shrunken75, zero calls after cutoff and no stored accepted evidence. A late task-read fixture cannot cause a later SDK operation.

Separate helper tests execute extracted rawOwnedDetail/remainingAuditDeadline and bounded task() source, asserting remaining3000ms control timeout at117/120 and72/75, no fetch after expiry, and rejection of a delayed read-only task query. Pre/post wrapper transport scheduling remains partially simulated in integration tests, but the actual helper source is separately tested and traced; this is materially stronger than the prior zero-time stub. Receipt lists these cases as PASS; no fresh execution/PASS claim by this reviewer. Fetch-body abort behavior follows actual signal use; no test here establishes every SDK internal retry or physical database cancellation.

Strict private path/file/type/ownership/byte caps, same-task executing SID/start/endAt checks, exact ordered initialize/list/tool catalog, original/postseal equality and later original/copy/UI equality are retained. Safe summaries contain only counts/state/elapsed/cutoff source and fixed error classes. Malformed/transport/terminal evidence never qualifies; late failures remain failures. No source/audit bytes, keys, envd tokens or prompt payloads are exported into new diagnostics.

## Future integration boundary

Policy hash is verified against both package and binding before require in the unreachable candidate path. Preserve this frozen offline artifact; do not remove the stop and infer execution authority. A future Hermes-only driver must bind the final accepted Autopilot product/compiled assets/new Hermes web digest and full-CLI qualification, fresh20tasks/5checks/6receipts/spend3/3, all retained cleanup/readiness/process ownership and separately reviewed one additional task/cumulative14 ceiling with remaining1search+1URL. Full-package exact-byte review/root stage GO remain separate.

No remaining material issue found in this revised offline correction scope. The prior AP-1 report remains historical; this revision closes its transport/deadline propagation concern without weakening evidence or authorizing another paid task.
