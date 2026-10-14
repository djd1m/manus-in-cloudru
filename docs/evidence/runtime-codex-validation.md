# S4b Codex validation ledger

2026-10-15. Exact delivered product: **`74f3f1536807d46d9f6daa5d1a6d16acdb183986`**. Root integrated the 61-file product delta from `484801c` into the Documents main working tree without hand-written product changes. Existing planning/review/evidence files were preserved. Final integrated-source tests/docs:record/docs:check and commit remain separate; this ledger does not seed a passing hash baseline.

## Source and local evidence

Independent [API/DB](../../features/runtime-adapters/s4b/FINAL-API-DB-REVIEW.md), [runner](../../features/runtime-adapters/s4b/FINAL-RUNNER-REVIEW.md), [UI](../../features/runtime-adapters/s4b/FINAL-UI-REVIEW.md), [diagnostic correction](../../features/runtime-adapters/s4b/review-fixes/DIAGNOSTIC-FIX-REVIEW.md) and [native-shell/history correction](../../features/runtime-adapters/s4b/review-fixes/NATIVE-SHELL-HANDOFF-FIX-REVIEW.md) retain their original findings and exact correction verdicts. Historical NO-GO entries are not erased.

[Shell gates](s4b-shell-gates.json) cover `7e4d10d3`; [exact-head history gates](s4b-history-gates.json) cover `74f3f153`: sandbox193, DB50, typecheck/API build and API confirmation271 passed. The first API archive-boundary run timed out at its unchanged5-second limit; its failure is retained, followed by the unchanged full-suite confirmation. The cause was not established. Web25/web build and explicit Codex/personal-local browser evidence were reused only for the documented unchanged-source delta. These historical receipts are not a substitute for the final integrated-main full gate run. Automatic docs verification includes default browser and explicit preparation, personal LOCAL and Codex gates; paid personal/browser probes must never be automatic docs:record steps.

## Actual Cloud.ru E2B evidence on 74f3f153

| Observation | Evidence and result | Limit |
| --- | --- | --- |
| Personal Codex check | [personal receipt](s4b-live-shell-v2-personal.json): native staged-script invocation, exact48-byte nonce, readiness and cleanup404 PASS | Owned QA account only; not seeded/global operator readiness |
| Keyless recipe and selected task | [selected receipt](s4b-live-shell-v2-remaining.json): recipe validation, dependency/profile/context assertions and exact51-byte browser download | First strict bare-command audit failed because native command used the absolute wrapper path; historical FAIL retained |
| Bare native wrapper | [supplement](s4b-live-shell-v2-supplement.json): item_10 command body exactly `qa-codex /artifacts/codex-proof.txt`, non-login shell, correlated result0, exact51-byte download, cleanup404 | **Exactly-one-call scenario FAIL: 9 native calls.** No command-text repair observed, but full tool-argument absence cannot be independently established |
| Cancellation | [independent cancellation](s4b-live-shell-v2-cancellation.json): task interrupted, application cleanup confirmed, direct404 PASS | Separate scenario; not inferred from a successful task or local mocks |
| Final resource state | Cancellation postflight: active tasks0, pending personal checks0, unsettled task cleanup0, active validations0; all listed owned sandbox IDs404 | QA rows/receipts retained; no forensic-erasure claim |

The wrapper asserts effective cwd, ordinary variable, managed profile/model and dependency-based executable lookup, then copies/compares the exact reference. It also checks installed native skill files. This supports effective context and actual bare dispatch in the supplement, **not semantic consumption of all installed skills**. The shipped parser persists command text but not the native tool's separate workdir/env arguments; do not claim independently observed absence of those unpersisted arguments. [Assessment](../../features/runtime-adapters/s4b/LIVE-SHELL-V2-ACCEPTANCE-ASSESSMENT.md) and [supplement note](../../features/runtime-adapters/s4b/LIVE-SHELL-V2-SUPPLEMENT.md) preserve the distinction.

Earlier QA/predispatch diagnostics, failed native-shell attempts and failed receipts remain in `docs/evidence/s4b-*` and their linked feature notes. Do not overwrite them with the latest success or infer a product defect solely from the failed single-call instruction-adherence scenario. No automatic retry or new paid probe is authorized by this documentation.

## Operational state and remaining gates

Running main is still accepted **S4a release `44470392a6f0e78f3b804037525e0a63d8525e1a`**, managed by the API/web user LaunchAgents in a Library release directory with private Library configuration. [Cutover evidence](../../features/operations/accepted-release-staging/CUTOVER.md) proves health/browser readbacks and one controlled API respawn; it does not prove reboot readiness. Documents checkout edits do not modify that deployed release. PostgreSQL/tunnel remain under their existing controls.

Root must finish final integrated-source verification and docs hashes, then separately decide/execute any S4b release staging/cutover with zero-work checks, correct helper/asset identities and rollback. No paid owner recheck or readiness seed is implied. The exact single-call supplement remains failed; workdir/env observability and all-skills semantic proof remain limitations. OpenCode/Hermes/S5/B-C and the full four-runtime goal remain open.
