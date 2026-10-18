# Hermes r6: bounded E2B dispatch readback

2026-10-18. The failed task's QA API log reports phase `asset-control` at 13:55:13.813 UTC. In the tested source, asset control precedes the transition to `sandbox-create` and the SDK `factory.create` call. This supports that the product had not reached its normal create call when the error was recorded.

A read-only E2B inventory at 14:02 UTC found no running or paused sandbox started after 13:55:12 UTC. The bounded VM logs lacked a reliable task-to-request correlation. Therefore the **literal number of E2B create HTTP requests remains unknown**; neither the task's `not_started` state nor the absence of a current sandbox proves it was zero. No cleanup or provider operation was performed during this readback.

The r6 task remains one consumed user-task admission. Its TinyFish spend and task-owned web receipts were zero, and the independently reviewed QA ledger remains 21 tasks, five personal checks, six completed receipts, with search/fetch spend 3/3. See [the actual failure review](HERMES-ONE-N2-R6-ACTUAL-FAILURE-INDEPENDENT-REVIEW.md) for the task and cleanup evidence. This readback does not grant another admission.
