# Tasks

- [x] Pure endpoint/domain config and readiness: AC-401/402/405.
- [x] Existing factory/app transport wiring and exact template selection: AC-403/404.
- [x] Focused tests, API build and cross-workspace typecheck.
- [x] Independent Astra review of the final implementation: no HIGH/BLOCKING transport-code findings; canonical ledger pointer reconciled.
- [x] Record/check evidence hashes after updating AC-201 wording, manifest and documentation.
- [x] Root operational verification for one bounded QA run: protected route → API → sandbox commands/files → FM task → streamed result/artifact → cleanup inventory. Broader reliability and production isolation remain unverified.

Local checks on 2026-10-12: `npm run test:api` exited 0 (199 passed, one DB test intentionally skipped by that command), `npm run test:db` passed that DB test separately, `npm run test:sandbox` passed 99, `npm run test:web` passed 4, and `npm run test:e2e` passed 3. These distinct suites total 306 passing tests (199 + 1 + 99 + 4 + 3); repeated suites inside `docs:record` are counted once. `npm run typecheck`, `npm run build:api`, `npm run build:web`, `npm run docs:record` and `npm run docs:check` exited 0. See [validation evidence](../../../docs/evidence/e2b-embed-validation.md). The E2B factory suite includes an actual SDK HTTP fixture: create went to the local control server; file and command requests went to a different local sandbox proxy. Root-owned [live transport](../../../docs/evidence/e2b-live-transport.json), [workspace](../../../docs/evidence/e2b-live-workspace.json), [UI](../../../docs/evidence/e2b-live-ui.json), [cleanup inventory](../../../docs/evidence/e2b-live-cleanup.json) and [summary](../../../docs/evidence/e2b-live-summary.json) receipts now document one bounded live QA run. The first UI attempt timed out in settings before a task; the second passed after web restart and hardened waits, without an isolated cause for the first timeout.
