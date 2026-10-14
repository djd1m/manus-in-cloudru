# Autopilot Sol brief

Implement only the two code targets in `06_implementation_plan.md`, following `01_requirements.md`. This is an S-tier tooling improvement, not an application feature or a new verification system. Read project AGENTS and code-impl; use Autopilot Sol for implementation. Independent Astra reviews the returned diff; root owns final gates and recording.

Reuse existing feature selection, validation, snapshot discovery, command invocation and record shape. Deduplicate exact verify names only within the invocation. Run every selected distinct command, then reject changed selected inputs/manifest/map before publishing all selected records. Never consult previous passing evidence to avoid execution. Keep check semantics unchanged.

Only `scripts/docs-drift.mjs` and new `scripts/docs-drift.test.mjs` may change. Do not modify package.json, lockfiles, manifest/evidence, application code, DB schema, test-db, S5 work, or operational configuration. No provider calls, deployments or installs. Tests use temporary local fixture roots; execute `node --test scripts/docs-drift.test.mjs`. No full `docs:record` on an actively changing checkout.

Return exact commit and diff, the dedicated test output, explanation of command order and failure/stability publication boundaries, and any unverified limits. Keep the implementation small; no exported framework, flags, cache or scheduler. Plan-gate evidence is in `PLAN-GATES.md` once root planning completes.
