# S4a final narrow UI/test fix review

Actual detached commit `b2b583a6dd1ccf3b13995945606ebafd1492ca19`, diff from `afd6dad333302e65c16a4d0c1677c1a8ac8e59a5`, exactly five files in `/tmp/cloudru-manus-s4a-review`. **Scoped static GO: UI2-F1, UI2-T1 and UI2-T2 closed.** No new blocker found in this fix delta. No tests, provider calls or source edits performed by this reviewer; final execution gates and live acceptance remain root's responsibility.

## God-object growth (BLOCKING)

No issue in the five-file delta.

## Security violations (BLOCKING / HIGH)

No new issue. Prior live trace/video/screenshot-off correction is unchanged. Cleanup remains restricted to explicitly generated QA email and local manusru_e2e; no owner/broad database reset added.

## Architectural concerns (HIGH / MEDIUM)

**UI2-F1 closed:** composer submit now invalidates prior personal requests before its async work and uses the same request-generation-guarded refreshPersonal as initial/visibility reads. Superseded submit refresh returns undefined and refuses launch while preserving the draft; it does not publish an obsolete state. The added test deliberately holds the old ready visibility response, completes a newer submission not-ready read, then resolves the old response and asserts no create, disabled submit and unchanged text. This reproduces the reported causal ordering rather than asserting the implementation counter directly.

## Anti-pattern violations

No new finding. Existing request refresh is a read, not an automatic provider retry.

## Type / contract issues

**UI2-T2 closed:** cancelled-check cleanup now remains failed/not-ready in its own component test. A separate completed-probe/failed-cleanup fixture becomes ready only after cleanup repair, then tests disable. Mock restoration/reset between cases removes prior test state leakage. These are honest distinct UI contracts; backend settlement correctness remains separately tested/reviewed.

## Edge-case sweep

Checked the new superseded-read undefined branch, failed refresh null branch and draft preservation. No task creation occurs when the submit read is superseded or reports not-ready. The change does not alter source/recipe selection or FM credential handling.

## Test quality

**UI2-T1 closed:** cleanupQaAccount now performs owned cleanup in one transaction: identifies all owned user/internal tasks, refuses any nonterminal or unresolved creation/cleanup, removes owned share/check dependencies, deletes only the same terminal/clean task IDs, checks affected count, then removes other QA validation/user rows. A mismatch throws and rolls back rather than deleting the account around a changing task. It finally verifies user/FM/check/task rows are gone. This addresses the exact internal Task→User FK previously reported and reproduced by root, while preserving unknown-resource retention.

The helper's task dependency order matches the inspected schema; only this test's generated owner is eligible. It does not infer sandbox cleanup from mere terminal execution: confirmed is required, or not_needed with definitive not_started. Actual control404 remains root's independent live evidence boundary, not something this DB-only helper fabricates.

`scripts/test-db.mjs` now forces NODE_ENVtest while preserving the existing guarded local test database URL and RUN_DB_TESTS flag. This is appropriate test-runner isolation and avoids inheriting production/development configuration into the DB suite; it changes no deployed environment or product runtime behavior.

## Process / done-ness gaps

Root reported prior afd6 real DB45/default browser19 PASS and the exact local cleanup failure; those are not relabeled as b2 results. The updated mandatory `test:e2e:personal:local`, affected web tests, DB runner and required final gates must pass on b2. A root-approved provider/live run remains separate; this review does not certify its outcome.

## Production safety

No new provider execution, deployment, migration or application runtime behavior beyond the guarded composer read-order correction. No scope expansion found in the test-only fixture/runner changes.

## Suggestions only (LOW)

None needed for this narrow correction.

## Skipped checks

Execution of tests/typecheck/build/browser/provider prohibited for this review; root owns those. Previously accepted unchanged UI/source/runner surfaces were not re-reviewed from scratch. Only this review document was written in main; no source or test files edited.
