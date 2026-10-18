# Independent actual review: observed-now full20 archive

2026-10-18, Astra. **GO to use this exact NEW observed-now baseline as the pre-startup conservation reference.** Not proof of historical last-four event/artifact continuity; not startup/admission/readiness/native acceptance. Reviewer used local files and pure evaluation only, with no DB/HTTP/E2B/provider operation.

## Bound actual artifacts

Private root `/tmp/manus-s5b-hermes-one-n2-archival-baseline-r3-20261018` is0700; package/binding/receipt/manifest/projection/log are regular non-symlink0600 files. execution.log is empty.

| Artifact | Bytes / SHA256 |
|---|---|
| safe-projection.json |50431 / b9e62ed97d58eb2d56cdd9da30787baad4784e725a140f9bbc20b23dd496dd49|
| archive-manifest.json |3981 / fd87c289723b0d218d88047626a04dc9714611dc870cc547e62bcc92c81b693d|
| archive-receipt.json |681 /299197b3b6766cd7c162fd2b4b35b51352d99a5b89b857ab441f6d75c2ed0fc1|
| executed package.json |822e32280a4ef36ca7353090c34e5dd6cc3ca6d1ee13ae40b4dd59b7563e0163|
| executed binding.json |c1fcdfbd7fe752f77d8e8217fc22023fa95911ada6118a85bd45d2f9c1a16bca|

Reversing only package.go reproduces reviewed package51fc224…. Reversing binding.go and its package-hash update reproduces reviewed pre-execution bindingf0519fef…. Actual collector/projection/evaluator/two-read/io/db-target module hashes match package entries; no executable delta observed. No secret was introduced by the binding changes.

## Actual outcome and independent checks

Receipt status CURRENT_FULL20_BASELINE_CAPTURED_PENDING_INDEPENDENT_REVIEW; four READ ONLY transactions and29 HTTP GETs reported, zero DB writes/services/E2B/provider calls. First completed observation13:10:28.338Z, second13:10:29.861Z,1523ms apart. Source captureTwo waits1500ms and refuses unequal canonical bytes/hashes before writing this successful output.

Independently canonicalized the saved projection and reproduced its exact50431bytes/SHA. Pure historical evaluator passed again against the hash-matched immutable inputs:20tasks,5checks,6completed receipts/spend3/3, caps4/4, cumulative user13/personal4/preparation0;16 historical task metadata matches and last4 IDs/outcomes match. Nine historical input hashes still match and independent pure SID derivation produces exactly27 bound IDs.

Projection contains142 event metadata rows,12 artifact metadata rows,4 settings and10 migrations. All active task/check/preparation/reconciliation/harness/open-receipt counters are0. QA account is enabled at the pinned revision/caps. Main account remains enabled at pinned revision/caps100/100 with0receipts/0spend/open0; sessionCount1. FM retained fields are model/generation plus encrypted-presence booleans, and evaluator confirms the historical generation/model/migrations/settings match.

Event fields are only id/taskId/sequence/type/createdAt; artifacts only id/taskId/safeKind/size/createdAt. No event.data, raw executionSnapshot, artifact path/content, prompts, session token, ciphertext or provider payload appears. SHA covers the safe projection, not hidden payloads. Public/allowed snapshot identity scalars and existing migration checksums retain their declared scope.

## What execution evidence establishes—and its limits

Only one shared projection is retained. Equality of both reads is supported by the executed exact captureTwo code, successful receipt, timestamps and matching digest; there are not two independently retained payload files to compare anew. The pure evaluator deliberately returns freshFull20ProjectionStable=false because it cannot independently create that observation; the executed two-read path establishes the true flag.

Four transactions correspond to QA/main in each of two rounds, with RepeatableRead/SET TRANSACTION READ ONLY and bounded SELECTs. This is source-bound collector evidence, not a database-server audit of every concurrent actor or an atomic transaction spanning both databases. It establishes approved metadata conservation and current stability, not arbitrary row-content equality or absence of unrelated concurrent changes outside the projection.

Manifest reports QA ports off, main alive/health200 and27 owned SID404, accounting for29 GETs. Reviewed io enforces pinned origin, manual redirects, exact final URL, post-await deadlines and no retries. Individual response bodies/headers are deliberately not stored; the review accepts this source-bound execution receipt, not a new independent live readback. Logical timeout would fail before dependent acceptance; no timeout is recorded.

## Authorized use

Preserve historicalLast4EventArtifactContinuityProven=false and actualRuntimeApiReadinessStillPending=true. Do not edit old receipts or mark their missing metadata historically unchanged. Bind this manifest/projection plus this separate actual-result review in the prestart comparator; leave immutable archive statuses/independentReviewStatus=pending untouched. Comparator should compare a fresh current projection to these exact bytes without rebasing.

This GO opens only use of the new conservation reference. Exact comparator binding/execution, startup reconciliation readback, actual API readiness and one-task package admission/wrapper/audit/ledger/UI/cleanup gates remain separate. A later mismatch stops, never refreshes the expected archive opportunistically.

Only this review note written; dz recall consulted.
