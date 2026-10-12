# Proposed tasks
- [ ] S1 owned library/defaults/task snapshots/A UI with manual Claude harness.
- [ ] S2 bounded source-first imports and provenance.
- [ ] S3 keyless startup validation, staleness and truthful cleanup.
- [ ] S4 real native Claude/Codex/OpenCode/Hermes adapter acceptance.
- [ ] S5 separately gated external MCP search/fetch capability.
- [ ] Per-slice independent review, real UI/live receipt, docs alignment.

## S1 local evidence (partial, 2026-10-12)

The manual Claude instruction handoff and unchanged sandbox terminal/artifact regressions passed in `npm run test:sandbox` (90 tests). The task-only picker behavior passed in `npm run test:web` (5 tests), and `npm run build:web` passed. A targeted API suite excluding DB/client-dependent tests passed (192 tests), including task selection validation, auth and terminal/artifact regressions. S1 acceptance remains open: Prisma engine downloads returned HTTP 403 in this sandbox, so full API, real PostgreSQL, migration and browser E2E checks have not passed here. No live FM/E2B acceptance is claimed.
