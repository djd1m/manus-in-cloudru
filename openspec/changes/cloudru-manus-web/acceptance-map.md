# Acceptance map and doc-code drift ledger

Accepted local scope 2026-10-12. Exact test paths were reconciled with the implementation and independent review. Actual repeatable verification commands and source/doc hashes are recorded by `npm run docs:record` in `docs/evidence/feature-hashes.json`; live cloud execution remains NOT-CHECKED. The [E2B Embed transport delta](../e2b-embed-connection/specs/e2b-embed-connection/spec.md) adds AC-401–405 to this ledger.

| Acceptance | Feature/source plan | Tests | Evidence/status |
| --- | --- | --- | --- |
| AC-101 | byok-fm | `apps/api/src/__tests__/fm-settings.test.ts`, `apps/api/src/__tests__/credential-crypto.test.ts`, `apps/api/src/__tests__/fm-settings-db.test.ts` | Local verification; see feature-hashes.json (live NOT-CHECKED) |
| AC-102 | byok-fm | `apps/api/src/__tests__/fm-settings.test.ts`, `apps/api/src/__tests__/credential-crypto.test.ts`, `apps/api/src/__tests__/fm-settings-db.test.ts` | Local verification; see feature-hashes.json (live NOT-CHECKED) |
| AC-103 | byok-fm | `apps/api/src/__tests__/fm-settings.test.ts`, `apps/api/src/__tests__/credential-crypto.test.ts` | Local verification; see feature-hashes.json (live NOT-CHECKED) |
| AC-104 | byok-fm | `apps/api/src/__tests__/fm-settings.test.ts`, `apps/api/src/__tests__/credential-crypto.test.ts` | Local verification; see feature-hashes.json (live NOT-CHECKED) |
| AC-201 | cloudru-e2b | `packages/sandbox/src/__tests__/sandbox-manager.test.ts`, `apps/api/src/__tests__/execute-task.test.ts`, `apps/api/src/__tests__/task-endpoints.test.ts`, `apps/api/src/__tests__/e2b-factory.test.ts` | Local verification; see feature-hashes.json (live NOT-CHECKED) |
| AC-202 | cloudru-e2b | `packages/sandbox/src/__tests__/sandbox-manager.test.ts`, `apps/api/src/__tests__/execute-task.test.ts`, `apps/api/src/__tests__/task-endpoints.test.ts` | Local verification; see feature-hashes.json (live NOT-CHECKED) |
| AC-203 | cloudru-e2b | `packages/sandbox/src/__tests__/sandbox-manager.test.ts`, `apps/api/src/__tests__/execute-task.test.ts`, `apps/api/src/__tests__/task-endpoints.test.ts` | Local verification; see feature-hashes.json (live NOT-CHECKED) |
| AC-204 | cloudru-e2b | `packages/sandbox/src/__tests__/sandbox-manager.test.ts`, `apps/api/src/__tests__/execute-task.test.ts`, `apps/api/src/__tests__/task-endpoints.test.ts`, `apps/api/src/__tests__/fm-settings-db.test.ts` | Local verification; see feature-hashes.json (live NOT-CHECKED) |
| AC-205 | cloudru-e2b | `packages/sandbox/src/__tests__/sandbox-manager.test.ts`, `apps/api/src/__tests__/execute-task.test.ts`, `apps/api/src/__tests__/task-endpoints.test.ts`, `apps/api/src/__tests__/e2b-factory.test.ts` | Local verification; see feature-hashes.json (live NOT-CHECKED) |
| AC-401 | e2b-embed-connection | `apps/api/src/__tests__/e2b-connection-config.test.ts`, `apps/api/src/__tests__/e2b-factory.test.ts`, `apps/api/src/__tests__/task-endpoints.test.ts` | Local configuration tests; live NOT-CHECKED |
| AC-402 | e2b-embed-connection | `apps/api/src/__tests__/e2b-connection-config.test.ts` | Local validation tests; live NOT-CHECKED |
| AC-403 | e2b-embed-connection | `apps/api/src/__tests__/e2b-connection-config.test.ts`, `apps/api/src/__tests__/e2b-factory.test.ts`, `apps/api/src/__tests__/task-endpoints.test.ts` | Local SDK transport fixture; live NOT-CHECKED |
| AC-404 | e2b-embed-connection | `apps/api/src/__tests__/e2b-connection-config.test.ts`, `apps/api/src/__tests__/e2b-factory.test.ts` | Local selector forwarding; live NOT-CHECKED |
| AC-405 | e2b-embed-connection | `apps/api/src/__tests__/e2b-connection-config.test.ts`, `apps/api/src/__tests__/e2b-factory.test.ts`, `apps/api/src/__tests__/task-endpoints.test.ts` | Completeness only; live NOT-CHECKED |
| AC-301 | web-workspace | `e2e/workspace.spec.ts` | Local verification; see feature-hashes.json (live NOT-CHECKED) |
| AC-302 | web-workspace | `e2e/workspace.spec.ts` | Local verification; see feature-hashes.json (live NOT-CHECKED) |
| AC-303 | web-workspace | `e2e/workspace.spec.ts` | Local verification; see feature-hashes.json (live NOT-CHECKED) |
| AC-304 | web-workspace | `e2e/workspace.spec.ts` | Local verification; see feature-hashes.json (live NOT-CHECKED) |

Source paths for every row: features/<feature>/06_implementation_plan.md. After each tested feature add command, exit/result, execution mode, observed behavior, changed path deviations and remaining limitations. Browser route-group paths are reviewed explicitly because the installed K2 parser rejects their valid Next.js punctuation.

Observed changes from the plan: FM settings service is `apps/api/src/services/fm-settings.ts`; SDK seam is `apps/api/src/services/e2b-factory.ts`; compiled database package is built before API startup. The test-only sandbox is controlled so output arrives after browser subscription. Regression cases cover stale responses, old sockets, terminal CAS, event caps and binary downloads.

The automatic guard checks exact acceptance/test mapping and recorded hashes; it does not prove semantic compliance by itself. Independent code review and tests are required before accepting a new baseline. Default FM/DNS egress does not establish arbitrary internet browsing. Cloud.ru template build, endpoint connectivity, provider authentication and network isolation require separate live evidence.
