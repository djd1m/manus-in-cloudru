# R6 bounded E2B dispatch audit

2026-10-18. Read-only observation for the failed Hermes task at 13:55:13.527–13:55:14Z. The immutable r6 receipt is `/tmp/manus-s5b-hermes-one-n2-admissions-r6-20261018/receipt.json`, SHA-256 `f228bc3ef529bf3870e5dd27491ce36faf34401c28e2b79986147cc9aa653327`.

The private QA API log `/tmp/manus-s5b-hermes-one-n2-executable-r5-20261018/api.log` has one exact-task error at 13:55:13.813Z with phase `asset-control`. Its whole-file hash is intentionally omitted because the log can contain private task data. In the bound product source, `packages/sandbox/src/sandbox-manager.ts` sets that phase before asset observation (lines 295–296), then sets `sandbox-create` immediately before `sandboxFactory.create` (lines 310–311). `apps/api/src/services/e2b-asset-observer.ts` performs template tag/build-status reads in the pre-create phase. The phase is strong source-path evidence that this execution had not reached the product create call. It is not a provider request log.

Read-only VM `docker logs --since 2026-10-18T13:55:13Z --until 2026-10-18T13:55:15Z --timestamps` returned 76 API lines and zero client-proxy, orchestrator or ready lines. These logs supplied no exact-task/create-request correlation. The literal historical E2B create HTTP dispatch and provider acceptance counts remain **UNKNOWN**; the lifecycle value `not_started` does not resolve them.

At 14:02:58Z, a read-only SDK 2.46.1 inventory query against the retained QA control origin, filtered `startedAfter=2026-10-18T13:55:12Z`, returned zero running/paused sandboxes in one complete page (`hasNext=false`). This establishes no *current visible* running/paused orphan from that window at the observation time. It does not reconstruct expired or transient sandboxes. No E2B create, stop, delete, provider mutation or task retry was performed.

Decision: **NO-GO for closing the literal historical create count as zero** without correlated ingress/provider evidence. R8 may use a separately reviewed, fresh current-orphan inventory; it must retain the historical HTTP count as UNKNOWN.
