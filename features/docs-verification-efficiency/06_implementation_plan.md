# Implementation plan

Inputs read: `scripts/docs-drift.mjs`, `docs/evidence/feature-manifest.json`, project AGENTS, installed feature-adr and code-impl/code-critic skills. S tier: no 03_adr or 05_architecture required.

## Goal state

Each distinct selected verification script executes once in an invocation; all selected evidence is published together only after success against unchanged inputs. Preserve the current CLI and evidence schema.

## Tasks and dependency order

- TASK-1 (FR-1, FR-4): Refactor the existing record branch to collect selected features and a stable exact-script union before executing any command. Retain the current validation and check paths. Log each execution and the selected features it covers; stop on nonzero, signal or spawn failure. No new public module, export or CLI name.
- TASK-2 (FR-2, FR-3): Capture baseline selected snapshots and manifest/acceptance-map bytes before execution. After successful commands, repeat discovery and reads, explicitly reject newly accumulated snapshot errors and any changed paths/bytes. Prepare selected records from the verified baseline, preserving all other records. Write one sibling temporary file and rename after successful preparation; clean the temporary file on write/rename error. Do not write evidence earlier. Depends on TASK-1.
- TASK-3 (FR-1, FR-2, FR-3, FR-4, FR-5): Add `scripts/docs-drift.test.mjs`, copying the real script into each isolated fixture root (its root is relative to import.meta.dirname). Fixtures provide minimal valid OpenSpec/map/manifest, prior evidence and npm scripts that append an invocation log, fail or mutate fixture inputs. Assert observable execution log, exit status, persisted record bytes and check results; do not mock the deduplication or snapshot implementation. Depends on TASK-2.

## Required cases and review

Shared command referenced by two features executes once; both features retain their own exact `passed` lists. A later failing unique command leaves the complete old record bytes untouched. A successful command that changes a tracked source, document, manifest, acceptance map, or adds/deletes a discoverable source rejects with old evidence intact. Parameterized fixture cases are sufficient. Selecting one feature excludes unique commands belonging only to the other and preserves its old record; unknown selection executes nothing. A subsequent record invocation executes commands again. Successful records pass existing check, and later source drift fails check. Temporary output must not remain after handled publication failure.

## Parallel groups and checkpoints

One serial task group; source scope is disjoint from the S5 application repair. Coding may occur in an isolated Autopilot task while S5 coding proceeds. Root must not run real recording while selected source/docs are changing. Checkpoints: K1/K2 before dispatch; independent Astra diff review and root `node --test scripts/docs-drift.test.mjs` after returned delivery. A controlled real record/check run belongs to root after source freeze; report actual execution counts, not an invented speedup.

## Risks and amendments

Preserve discovery filters rather than introducing a second tracker. In-memory baseline and final comparison are not a persistent cache. Exact-script stable order preserves first occurrence, but repeated suite side effects disappear intentionally: checks must verify a frozen source state, not depend on being rerun for each feature. No new dependency/framework or application refactor. No amendments yet.

EXPECTED_CODE_TARGETS:
- scripts/docs-drift.mjs
- scripts/docs-drift.test.mjs
