# Final DB gate race diagnosis

2026-10-13. Read-only inspection of accepted source and `/tmp/cloudru-manus-s3-docs-record-attempt2.log`; no tests, code changes or live calls.

## Finding

**The observed failure is strongly supported as cross-file shared-DB fixture interference, not a demonstrated regression of cancellation CAS.** The failure ran in97ms, well below its five-minute recipe deadline. The late-ID test expected cancelled but read failed after retaining ID/failed cleanup.

`test-db.mjs` runs all DB files together against one `manusru_e2e` database. API Vitest config does not disable file parallelism. `harness-http-db.test.ts` creates a full app, which intentionally runs global startup Task/HarnessValidation reconciliation. Meanwhile another worker owns the validation service test. Its module processId/active job registry is not the newly constructed app's registry, so startup recovery treats that live test job as abandoned and can mark it failed before the test calls cancel. Cancel then correctly preserves an already terminal failed result.

The log provides direct evidence of the interfering class of writes: lines1811–1814 and3361–3364 attribute `UPDATE harness_validations SET status,completed_at ... cancel_requested_at IS NULL` to **harness-http-db.test.ts**, although that HTTP test does not create validation operations. Earlier lines134 onward similarly show its startup task-state recovery writes. Bound UUID/value parameters are not logged, so the exact failed row cannot be identified from the log alone; source ordering and observed behavior identify a concrete sufficient cause without claiming an executed deterministic reproduction.

There is a second fixture timing hazard: waiting for createOutcome=pending does not establish that factory.create has been entered. The service writes that state and checks cancellation before invoking factory.create. Cancelling in that gap can legitimately skip create and leave the test's release callback unset. That is separate from this failed-status assertion and should be removed from the same test family.

## Minimal Autopilot repair brief

1. Serialize **DB test files only** for RUN_DB_TESTS=1, using Vitest fileParallelism=false or the equivalent DB command flag. Keep ordinary unit-file parallelism unchanged. Keep within-test Promise.all concurrency tests intact; serialization must not weaken cancellation/admission/transaction race coverage.
2. In delayed-create fixtures, expose a factoryEntered deferred signal set inside factory.create, await it before cancel/release, and assert actual entry. Do not use an observed DB pending flag as proof a fake factory exists. Ensure delayed work is released/drained in bounded finally cleanup when assertions fail.
3. Retain exact expected cancelled, retained sandbox ID, failed cleanup, no user-code execution and blocked admission/deletion assertions. Do not change expected status to accept failed, overwrite terminal product status, add blanket retries, or replace synchronization with sleeps.
4. Root reruns the complete DB gate from a clean isolated fixture with enough repetitions to exercise scheduling, then completes interrupted docs:record/check. This fixes the identified shared-state scheduling conflict rather than rerunning until green. Preserve the failed receipt as evidence.

Production startup recovery assumes one active application owner during restart/activation, consistent with the current gated operational model. This diagnosis does not certify multi-instance rolling deployment; that is a distinct future lease/ownership question and is not a reason to add a new platform for this test fix. Current publish/S4 dispatch remains blocked until the deterministic DB gate passes.

## Root diagnostic and repair dispatch

Root full six-file realDB invocation with `--no-file-parallelism` passed36/36 on unchanged source; `/tmp/cloudru-manus-s3-db-serialized-diagnostic-attempt2.log`. Initial ad-hoc diagnostic omitted the application environment and failed missing FM_ENCRYPTION_KEY; that log is retained separately and is not a product failure. The earlier docs-record attempt1 incorrectly forced production NODE_ENV for unit tests and was corrected by unsetting NODE_ENV. Final docs-record attempt2 stopped at the observed cross-file race and wrote no new hash baseline.

Autopilot task8650c0a1 turn9 `turn-fc3aeb7d-e846-4e49-9579-4046de998792` accepted the reviewed two-file repair; S4 dispatch and S3 remote publication wait for returned diff, independent review and final gates. Main activation remains intact; no product behavior change or rollback is justified by this fixture diagnosis.

Autopilot b4299d1 was independently reviewed GO and integrated as b562bc6. The standard `npm run test:db` passed36/36 on the repaired configuration. The final all-feature docs:record invocation supplies repeated full DB gates as required by the repair plan, alongside ordinary API tests; production source is unchanged.
