# Tasks

- [x] Pure endpoint/domain config and readiness: AC-401/402/405.
- [x] Existing factory/app transport wiring and exact template selection: AC-403/404.
- [x] Focused tests, API build and cross-workspace typecheck.
- [x] Independent Astra review of the final implementation: no HIGH/BLOCKING transport-code findings; canonical ledger pointer reconciled.
- [x] Record/check evidence hashes after updating AC-201 wording, manifest and documentation.
- [ ] Root operational verification: protected route → API → sandbox commands/files → FM task → cleanup. Keep individual unavailable stages NOT-CHECKED.

Local checks on 2026-10-12: `npm run test:api` exited 0 (198 passed, one DB test intentionally skipped by that command), `npm run test:db` passed that DB test separately, `npm run test:sandbox` passed 95, `npm run test:web` passed 4, and `npm run test:e2e` passed 3. These distinct suites total 301 passing tests (198 + 1 + 95 + 4 + 3); repeated suites inside `docs:record` are counted once. `npm run typecheck`, `npm run build:api`, `npm run build:web`, `npm run docs:record` and `npm run docs:check` exited 0. See [validation evidence](../../../docs/evidence/e2b-embed-validation.md). The E2B factory suite includes an actual SDK HTTP fixture: create went to the local control server; file and command requests went to a different local sandbox proxy. This validates routing under test, not the operator's SSH tunnel or Cloud.ru VM.
