# E2B Embed connection — local validation, 2026-10-12

The transport change is verified locally at the config, SDK and API seams. `apps/api/src/__tests__/e2b-connection-config.test.ts` checks private URL/domain validation and health completeness. `apps/api/src/__tests__/e2b-factory.test.ts` uses the installed E2B SDK 2.46.1 against two local HTTP fixtures: sandbox creation reaches the control API; file and command requests reach the separate sandbox proxy. The management key stays outside the guest FM environment. `apps/api/src/__tests__/task-endpoints.test.ts` checks missing transport rejects a task before creation.

| Command | Observed result |
| --- | --- |
| `npm run test:api` | Exit 0; 199 passed, one DB test skipped by this command |
| `npm run test:db` | Exit 0; separate real PostgreSQL test passed |
| `npm run test:sandbox` | Exit 0; 99 passed |
| `npm run test:web` | Exit 0; 4 passed |
| `npm run test:e2e` | Exit 0; 3 browser scenarios passed with explicit demo sandbox |
| `npm run typecheck`, `npm run build:api`, `npm run build:web` | Exit 0 |
| `npm run docs:record`, `npm run docs:check` | Exit 0; five feature snapshots and 21 acceptance IDs |

The five distinct test suites passed **306 tests** in total: 199 + 1 + 99 + 4 + 3. Repeated suite executions during `docs:record` are counted once. The passing commands and source/document hashes are in [feature-hashes.json](feature-hashes.json); the acceptance mapping is in the [canonical ledger](../../openspec/changes/cloudru-manus-web/acceptance-map.md).

This local fixture evidence alone does not establish FM-backed task execution. Separate root-owned [live transport](e2b-live-transport.json) and [workspace](e2b-live-workspace.json) preflights observed the protected tunnel, sandbox create, command/file traffic and kill on the existing E2B installation. The later [live UI diagnostic](e2b-live-ui.json) completed one FM-backed task with browser WebSocket events and artifact download, observed invalid-key failure and active cancellation; [SDK inventory](e2b-live-cleanup.json) found zero running sandboxes before and after. These bounded results do not prove production reliability or complete network isolation. The [operator summary](e2b-live-summary.json) records the first failed settings-only attempt and later pass without claiming a proven cause for the first timeout.
