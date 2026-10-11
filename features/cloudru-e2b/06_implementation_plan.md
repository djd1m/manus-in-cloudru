# cloudru-e2b: implementation plan

Inputs read: 01_requirements.md; 03_adr/001-reuse.md; 03.5_quality_risks.md; 05_architecture.md; current source and reference documents.

Goal: satisfy every acceptance ID with observed tests, retaining external dependency limitations.

- [ ] Implement AC-201 under ADR-001: Live sandbox factory receives explicit self-hosted endpoint/domain/template/control credential; never silently uses public hosted defaults.
- [ ] Implement AC-202 under ADR-001: Only owner FM credential/model enters the sandbox; research-compatible run-agent emits parsed events even across chunk boundaries.
- [ ] Implement AC-203 under ADR-001: CLI rejection/nonzero exit produces failed state; sandbox cleanup runs on success, failure and cancellation.
- [ ] Implement AC-204 under ADR-001: Artifacts are collected durably before terminal completion and sandbox kill; owner-only downloads survive sandbox deletion.
- [ ] Implement AC-205 under ADR-001: Demo mode is explicit and identified; missing live configuration fails clearly; live acceptance remains pending without measured Cloud.ru execution.
- [ ] Verify A1: CLI emits valid result then exits nonzero: no completed state.
- [ ] Verify A2: Final result before artifacts and split JSON chunks: no data lost; artifacts downloadable after kill.
- [ ] Run `packages/sandbox/src/__tests__/sandbox-manager.test.ts` and record actual command/result.
- [ ] Run `apps/api/src/__tests__/execute-task.test.ts` and record actual command/result.
- [ ] Run `apps/api/src/__tests__/task-endpoints.test.ts` and record actual command/result.
- [ ] Run typecheck/build and applicable baseline regression tests; independently review changes.
- [ ] Update openspec/changes/cloudru-manus-web/tasks.md and acceptance-map.md after this tested feature; pending live checks stay pending.

EXPECTED_CODE_TARGETS:
- apps/api/src/config.ts
- apps/api/src/index.ts
- packages/shared/src/types/sandbox.ts
- packages/sandbox/src/sandbox-manager.ts
- packages/sandbox/src/artifact-collector.ts
- packages/sandbox/src/demo-sandbox.ts
- apps/api/src/services/execute-task.ts
- apps/api/src/services/task-repository.ts
- apps/api/src/routes/tasks.ts
- packages/sandbox/src/__tests__/sandbox-manager.test.ts
- packages/sandbox/src/__tests__/artifact-collector.test.ts
- apps/api/src/__tests__/execute-task.test.ts
- apps/api/src/__tests__/task-endpoints.test.ts

K1: run name-availability before creating new exports/modules. K2: run installed check-plan-completeness.mjs with --tier=M --require-requirements before coding. Proposed filenames may be reconciled with implementation as long as acceptance mapping remains exact.
