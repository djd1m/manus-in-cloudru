# Exact FM retry locator — S-tier repair
Inputs read: 01_requirements.md; parent ../03_adr/001-reuse-internal-task-for-personal-check.md and ../05_architecture.md for UI boundaries; actual e2e/workspace.spec.ts and /tmp/cloudru-manus-s4a-docs-record.log. Accepted main0fce092/product857 unchanged. No new ADR or product architecture work. K1 not applicable: no new exported names/modules.

- TASK-1: FR-1, FR-2. In e2e/workspace.spec.ts mobile failure/retry scenario, add exact:true to BOTH getByRole button name Повторить queries (visibility and click; currently around149/151). Preserve intended FM retry behavior, all assertions and personal-runtime retry control. Do not select first/nth, change labels or skip/retry the test.
- TASK-2: FR-1, FR-2, NFR-1. Root independently reviews one-file/two-locator diff, runs targeted mobile scenario and full default browser suite from fresh fixture, then resumes interrupted docs:record/check. Preserve failure evidence. Source success is unambiguous intended button selection and original checks passing; no provider/VM/key/product behavior change or paid live rerun required.

TASK-1 then TASK-2. New Autopilot task uses root-supplied manus/runtime-adapters-s4a@857 source, not retrying the failed old delivery task unchanged. Root owns actual gates/publication. This plan edits documentation only; no test/application code changed by planner.

EXPECTED_CODE_TARGETS:
- e2e/workspace.spec.ts
