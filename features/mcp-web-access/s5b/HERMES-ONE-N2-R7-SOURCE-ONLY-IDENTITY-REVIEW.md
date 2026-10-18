# Independent exact r7 source-only identity review

2026-10-18. **Scoped SOURCE-ONLY GO for the selected-harness and asset comparison repair against the currently pinned expected asset. No runnable package, startup, admission or replacement GO.** No DB/network/service/provider/task operation; no package/product modification. dz recall consulted.

| Artifact | Verified SHA256 |
|---|---|
| package.json |e19d77175201f9d13bdf6f27b851b4774881c85cab7c2bb555055b1f850e52f4|
| binding.json |61dff7815e21b25cf8e4c388ffd117b385beb0a2b7641ccc913e9c426d38b13b|
| driver.cjs |6c29a281e55c593e25d653fb588273562666acc9162934d1a2e1c9be4830b125|
| admitted-identity.cjs |54244de915fc25765454fd54c18d8adb0a76db919f15ecd69eb44e2613db7a8c|
| admitted-identity.test.cjs |102283f107b2aa4ef3be3fcccc9dcb004a6f2d453858eaa9660ac796e3bd52d8|

Root `/tmp/manus-s5b-hermes-one-n2-source-r7-20261018`. Independently ran offline-check: PASS, including negative identity fixtures, source hashes, immutable r6 failure receipt, selected retained suites and direct driver hard-stop. Candidate tracked git status is clean.

## Source repair

Compared the complete driver delta with r6. Before POST it takes the exact selected Hermes UI option revision, queries non-deleted harnesses under prior.qaUserId with that currentRevisionId, requires exactly one named Базовый, and then checks admitted material harnessId/harnessRevisionId/harnessName against that selected row. Product picker explicitly emits runtimeId+harnessRevisionId; product harness-selection resolves that revision under owner/deleted filters. This fixes the erroneous comparison with nullable runtime default without assuming preference fallback. Wrong material ID/revision/name rejects. Owner protection is supplied by the query and unchanged task-owner guard, not by matching a display label alone.

Both asset values are validated through the bound product RuntimeAssetSchema and then compared recursively with isDeepStrictEqual. This permits nested object-key reordering while retaining missing/extra/type/value equality. Schema source, compiled schema and shared entrypoint are explicitly hash-bound. Tests pass for order-only equality, altered selector/nested digest, invalid helper hash, null, candidate-only extra field and wrong harness/revision/name. Independent diagnostic additionally confirmed missing required field and wrong field type reject. Existing authorization/model/adapter/parser/web/deadline checks remain; task execution/audit/witness/cleanup bodies are otherwise unchanged.

## Precise limitations

The asset helper is not a universal strict-schema validator: RuntimeAssetSchema's outer object is non-strict, and identical unknown outer fields supplied on both candidate and expected pass the helper. Reviewer reproduced that case. For the actual separately hash-pinned expected asset, which has no such field, an added candidate field rejects through deep equality, so this is not an observed bypass of the reviewed comparison. Do not describe it as unconditional rejection of every schema-unknown field. Any future generalized use or changed expected asset should require explicit strict outer-schema handling and tests.

Wrong-owner coverage in the frozen identity test is a static assertion that the driver contains the correct owner/deleted/currentRevision query. Behavioral fixtures exercise material comparison; they do not simulate foreign-owner lookup or live DB authorization. Source inspection supports the current owner filter, but do not claim a live or behavioral wrong-owner test passed. An executable successor should include a focused pre-POST selection-query fixture for owner/deletion/duplicate/revision cases.

The driver imports node:fs on its first statement and throws unconditionally on its second statement. This is safely before any file read, environment parsing or operational import; README's phrase first executable line is imprecise. No binding flag can bypass this throw. Admission/startup launchers are absent, startup PID/receipt fields are null, every GO flag is false, newTaskPosts/newAdmissionsAuthorized are0. Removing the throw would be a new executable-source revision requiring review, not activation of this draft.

## Historical scope

Baseline21tasks/5checks/6receipts/spend3/3/cumulative user14 is expressly historical and verifiedFresh=false, tied to immutable r6 failure receiptf228bc3ef529bf3870e5dd27491ce36faf34401c28e2b79986147cc9aa653327. successOnly=null; full21 archival/startup requirements remain open. Copied full20/archive/r5 startup helpers do not establish current readiness. The actual r6 task stays failed/not accepted; zero TinyFish increment does not erase its consumed POST. E2B create-request occurrence remains explicitly unknown from that receipt.

This source-only repair creates no new task allowance and does not authorize changing old evidence. Any executable successor requires accepted full21 archive, a separately reviewed startup and explicit new attempt scope, current conservation/readiness and exact source/binding review, retaining all original actual witness/result/audit/ledger/UI/cleanup criteria.
