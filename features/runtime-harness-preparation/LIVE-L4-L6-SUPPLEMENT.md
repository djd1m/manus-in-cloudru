# Independent L4–L6 supplement after attempt2

Actual productef389d4d on isolated QA3223/4223. [L4/L6/cancel receipt](../../docs/evidence/runtime-harness-s3-supplemental.json), [reload/timeout continuation](../../docs/evidence/runtime-harness-s3-timeout-supplement.json). Root explicitly authorized these independent cases while L3 remained failed/open. No FM credential source was read and no FM task/provider call was issued.

- L6 PASS: starting from successful L2, name/overlay edit retained fingerprint and eligibility. Changed commands invalidated both; stale task submission returned409 with task count unchanged; stale default returned409. Default preference stayed unchanged.
- L4 PASS: step2 exited17, later forbidden marker absent, terminalfailed and cleanupGET404.
- L5 cancel PASS: observed wait-step marker while running, cancelled through UI, terminalcancelled and cleanupGET404. The script then incorrectly waited for hidden status after reload without opening its details; that diagnostic TimeoutError is preserved. The continuation opened details and confirmed persisted cancellation visibility without repeating cancellation.
- L5 timeout PASS: a separate5-second validation with a15-second wait reached timed_out, later marker absent, cleanupGET404. New admission after cancellation succeeded, demonstrating the slot was released after cleanup.

Three supplemental sandboxes total, sequential, all controlGET404. User/harness/validation rows retained for root's remaining L3 work; no unrelated data touched. These scoped passes do not override attempt2's exact-artifact/PATH failure and do not mark whole S3 accepted. No product code or current acceptance baseline changed.
