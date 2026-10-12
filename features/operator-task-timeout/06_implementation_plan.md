# Operator task timeout implementation plan

Inputs read: 01_requirements.md; 03_adr intentionally omitted for explicit S; 05_architecture.md; current shared/config/routes/execute/manager/generator; installed SDK timeout semantics.

- [x] Implement AC-601 under A1/A2: export DEFAULT_TASK_TIMEOUT_MS3600000 from shared; parse TASK_TIMEOUT_MS as strict decimal whole milliseconds,1min–24h; document env setting and startup validation.
- [x] Implement AC-602 under A1/A2: propagate resolved taskTimeoutMs through existing SandboxConfig/app to factoryTTL, CLI timeout and context; test default60min and a nondefault budget, including context text.
- [x] Implement AC-603 under A3: remove execution-plan arguments and PLAN_LIMITS use from routes/execute/manager/generator and adjust tests. Preserve actual FM model text. No new per-user quota logic. Any retained subagent limit is a fixed operational hint and must not be called a paid tier.
- [x] Verify AC-604 and A3/A4 in manager/API tests: failure/nonzero/cancellation cleanup stays unchanged; document existing-run deadline cannot be changed by this config. Root performs any TTL extension/artifact preservation separately for the exact owned sandbox.
- [x] Run config regression in apps/api/src/__tests__/task-timeout.test.ts; manager and generator tests; API/sandbox tests and typecheck once safe. Independent Astra review before final acceptance.
- [x] Update OpenSpec delta, canonical ledger/manifest and operator docs after measured tests. Do not rebuild/restart a watched active API or kill the current user task; root owns safe activation after it settles.

EXPECTED_CODE_TARGETS:
- packages/shared/src/types/sandbox.ts
- apps/api/src/config.ts
- apps/api/src/app.ts
- apps/api/src/routes/tasks.ts
- apps/api/src/services/execute-task.ts
- packages/sandbox/src/sandbox-manager.ts
- packages/sandbox/src/claude-md-generator.ts
- apps/api/src/__tests__/task-timeout.test.ts
- apps/api/src/__tests__/execute-task.test.ts
- apps/api/src/__tests__/test-helpers.ts
- packages/sandbox/src/__tests__/sandbox-manager.test.ts
- packages/sandbox/src/__tests__/claude-md-generator.test.ts
- .env.example
- DEVELOPMENT_GUIDE.md

K1: one new exported name DEFAULT_TASK_TIMEOUT_MS; source-census receipt docs/evidence/task-timeout-name-check.json. New test basename task-timeout.test is checked alongside ordinary source names; no runtime module or command is introduced. K2: installed checker --tier=S --require-requirements. Test helper/callsite adjustments are part of this bounded propagation change, not a broader architecture rewrite.
