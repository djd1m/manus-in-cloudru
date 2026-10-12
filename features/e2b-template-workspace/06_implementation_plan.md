# Workspace permission compatibility plan

Inputs read: 01_requirements.md; 03_adr intentionally omitted for S; 05_architecture.md; current SandboxManager source; root’s measured live transport and permission preflight.

- [x] Implement AC-501: retain fixed sandbox paths, existing factory/CLI/parser/collector; only adjust preparation in createAndExecute.
- [x] Implement AC-502 and A1/A2: check safe directories, skip fallback when writable, otherwise sudo -n install -d -o "$(id -u)" -g "$(id -g)" -m 700 /workspace /artifacts then verify.
- [x] Implement AC-503 at existing factory commands.run: normalize only actual SDK CommandExitError to stdout/stderr/exitCode; rethrow other errors. Add real-class regression plus generic transport rejection to apps/api/src/__tests__/e2b-factory.test.ts.
- [x] Implement AC-503 and A3: reject symlinks/failed privilege step/failed recheck before files/CLI, preserve safe error and finally cleanup.
- [x] Add behavioral command-sequence tests in packages/sandbox/src/__tests__/sandbox-manager.test.ts for writable/no-sudo, repaired, denied and symlink cases; assert no CLI after failures and kill.
- [x] Run sandbox tests/build and focused API factory tests/typecheck, independent Astra review; reconcile e2b-template/README.md and existing AC-202 evidence after measured tests. Live root acceptance must separately prove existing template repair and FM execution.

EXPECTED_CODE_TARGETS:
- packages/sandbox/src/sandbox-manager.ts
- packages/sandbox/src/__tests__/sandbox-manager.test.ts
- e2b-template/README.md
- apps/api/src/services/e2b-factory.ts
- apps/api/src/__tests__/e2b-factory.test.ts

K1: no new module, export or command name proposed; existing methods are modified in place. K2: installed check-plan-completeness with --tier=S --require-requirements. Parent/root owns any actual live run. No infrastructure resource mutation is part of this implementation.
