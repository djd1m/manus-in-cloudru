# Final DB test isolation — S-tier repair

Inputs read: 01_requirements.md, ../FINAL-DB-RACE-DIAGNOSIS.md, parent ../03_adr/001-reuse-owned-preparation-lifecycle.md and ../05_architecture.md for the already-reviewed single-owner recovery context; accepted main7c7502f; failed docs-record attempt2 log. Scope is test orchestration/fixture synchronization only. Coder Autopilot GPT-6 Sol; root owns final gates. No ADR needed for this bounded test fix, no product architecture change. K1 not applicable: no new exported names/modules.

- TASK-1: FR-1, NFR-1. In apps/api/vitest.config.ts set fileParallelism=false only when RUN_DB_TESTS=1; leave ordinary unit configuration unchanged. All existing explicit in-file Promise.all races remain. Success: the complete DB invocation cannot overlap app-startup recovery with another spec's live rows. Verify ordinary test:api and test:db under their real environment flags; inspect final diff for scope.
- TASK-2: FR-2, FR-3. In apps/api/src/__tests__/harness-validation-db.test.ts replace delayed-create pending-state polling as the entry barrier with a deferred factoryEntered promise resolved inside the injected create callback. Await it before cancel and sandbox release; cover sibling delayed-create fixtures with the same defect. Use bounded finally cleanup to release/drain owned fixture work on failure. Preserve all exact outcome, identity, kill/admission/deletion assertions and Promise.all tests. Do not alter product status semantics or add sleeps/retries. Verify full real-DB suite, not only the previously failing individual test.
- TASK-3: FR-1, FR-2, FR-3, NFR-1. Independent static diff review; root runs full DB gate repeatedly with clean isolated fixtures to verify deterministic scheduling, then normal test:api and docs:record/check. No readiness claim from an old green run. Success: same assertions pass without cross-file interference, and final diff contains only the two targets. Root supplies published source SHA and records command/result evidence; prior failed receipt retained.

Execution order TASK-1 then TASK-2 then TASK-3; no user permission pause needed. Reusing existing Vitest DB flag and injected sandbox factories, not introducing a global test bypass or recovery-disable switch. Failure during gate remains failure and blocks publication. No app code, migrations, provider calls or live key use authorized by this repair.

EXPECTED_CODE_TARGETS:
- apps/api/vitest.config.ts
- apps/api/src/__tests__/harness-validation-db.test.ts
