# Independent offline audit-polling correction review

2026-10-18, GPT-6 Astra. **GO for retaining this offline policy/prototype and continuing preparation; NO-GO for treating the current integration as ready for a future bounded operational run until AP-1 below is corrected. No paid/native acceptance or admission GO.** No package/test/candidate execution, DB/API call, sandbox or provider/model action performed. Only local byte/source comparisons and this report write.

Read all nine frozen files, complete diff versus accepted provenance driver, and prior Hermes diagnosis. Actual SHA256 values match author/package/binding:

| File | SHA256 |
| --- | --- |
| audit-window.cjs | 3fd38e0d727e6242fe61abd63127eaf71ca7c268171b66b55a0315f0656980db |
| audit-window.test.cjs | 2b4dc0c8802af84ae10eb19cc91673d1fe6b8854c47fbd9916a16b240a29ce2e |
| audit-integration.test.cjs | e057fee2da5f97828c4329904d7b63b0557d1b66170d4c1390ef7e3e3f0163c5 |
| driver-candidate.cjs | 63bc4393dda31a68d36418150949844c0f139a8532c843d91fd1b99b7e8f0b7c |
| focused-diff.patch | 78b6a428ee67286cab61839f34b8c7f5a77fb73b2691dac4cb67d92af5aa587e |
| package.json | 7a223db7b739d546a311dc5ea25be64425028ad6356e5f32411bc5bf20dfedfe |
| binding.json | 4443904cd652cdcc36c14c3e3f3b8e412cf194d4c5af20323075e2cd85d8c952 |
| offline-tests.json | 07b062ea0924be3af60b853de814c810fdbade1b6c51a7e847a2d366ecf02112 |
| REVIEW.md | 89fcf6be043291013715868850f00c83610a8bede5028fcb6a516ac8eb580bc6 |

## AP-1 — MEDIUM: acceptance cutoff is enforced, but in-flight observation does not share that deadline

`driver-candidate.cjs:854–864` calls reserveHandle/ensureWithin before and after `throughOwnedHandle`, but passes no absolute cutoff into that wrapper. Discovery still uses timeoutMs/requestTimeoutMs5000 at879–881; byte reads use5000 at896–897. The unchanged wrapper at387–399 performs before/after task reads and rawOwnedDetail requests with independent8000ms timeout at342–343 (plus possible first-handle construction). Therefore a scheduled poll starting at117s can perform work beyond120s, or beyond an earlier product cutoff, before the final ensureWithin rejects it. A late successful audit is **not accepted**, which is correct; however the claimed hard observation-window bound is not established. Database reads are also not raced against the remaining observation budget.

Concrete falsifier: start the last poll just before the original cutoff, let the pre-read control call consume the remaining time, then ensure no SDK discovery/original/postseal operation starts after cutoff and the observer returns the fixed elapsed class without waiting a fresh5/8seconds. Current code continues through the wrapper. `audit-integration.test.cjs:44–58` replaces task/throughOwnedHandle with zero-duration fixtures and does not invoke the supplied operation, so complete60/90, pending120 and product75 tests cannot expose this seam.

Carry the single absolute cutoff/remaining budget through the whole observed operation, including owned control before/after, SDK command/file-read timeouts and task-read waits. Refuse launching a next suboperation once remaining≤0; bound or cancel in-flight work using supported mechanisms and do not merely race an uncancelled callback that can later publish acceptance. Retain final ensureWithin as an additional acceptance check. Add fake-clock cases with latency across control/read/postseal, a deadline clamped earlier after startup, and a completion that arrives beyond cutoff. If the intended contract is only “never accept late” rather than bounded work, author must explicitly narrow that claim and obtain an operations decision; this review does not silently weaken the original deadline requirement.

## Properties confirmed by source inspection

The policy anchors admissionCutoff at admittedAt+120000 and only shortens it with observed finite product deadlines; cadence never resets that original cutoff. Default3s/40polls spans0…117s for immediate observer start, then waits to120s and classifies elapsed. Starting later still uses original admission cutoff. Distinct early count exhaustion is classified separately. Max40original reads and81 explicit owned-handle operations are enforced; these are logical-operation bounds, not an internal HTTP retry count or an elapsed-time guarantee.

Terminal task detection fails closed; transport, malformed JSON, wrong two-tool catalog and postseal inequality cannot qualify. Safe summary contains counts/elapsed/state/cutoff source and static classes only. No raw audit bytes, credential, prompt or source token is added to receipts. The policy supports only specified marker states; no cross-task evidence substitution.

Independent full-diff reconstruction exactly matches focused-diff.patch. Source slices DISCOVER_TASK_AUDIT(1242chars), validateTaskAudit(1850chars) and COPY_TASK_AUDIT(1193chars) are byte-identical to accepted driver. Exact private path/type/ownership/size, ordered initialize/list, exact two tools, original/postseal equality and later original/copy/UI proof remain. These unchanged checks preserve evidence semantics; AP-1 is about time delivery, not a relaxed catalog/copy validator.

The integration test extracts actual validation/capture function source into a VM with controlled dependencies, rather than running full candidate or a copied reimplementation. It substantively checks capture60/90s, pending120, product75, terminal18, transport, malformed envelope, wrong tools and byte mismatch. The policy test includes early poll/handle budgets. Offline-tests.json reports these PASS, but reviewer did not execute them and the in-flight latency seam remains untested.

## Offline safety and next preparation gate

Candidate checks offlineOnly=true/go=false then unconditionally throws OfflineOnlyAuditCorrectionNoAdmission at top level, before receipt initialization/DB/resource use. No receipt.json exists; GO flagsfalse, PIDsnull, future Autopilot SHA and Hermes web digestnull. New policy hash is checked against package+binding before require in the currently unreachable integration path. The frozen artifact is safe to keep offline; do not remove its stop or populate live bindings as a shortcut.

After AP-1 and its causal tests are reviewed, preparation can incorporate the corrected policy into a separate Hermes-only package bound to the **returned accepted product repair** and full-CLI qualification. Fresh20/5/6/spend3/3, original history/cleanup/readiness, one remaining provider pair and any separately reviewed user14 ceiling remain mandatory. This prototype grants zero admissions and cannot compensate for the Hermes CLI/catalog/stdout product issue. Preserve the prior failed N2 receipt and accepted3N1/Codex/OpenCode N2; no automatic retry or paid acceptance follows.
