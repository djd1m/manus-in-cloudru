# Acceptance map and doc-code drift ledger

Accepted local scope 2026-10-12. Exact test paths were reconciled with the implementation and independent review. Actual repeatable verification commands and source/doc hashes are recorded by `npm run docs:record` in `docs/evidence/feature-hashes.json`; one bounded live FM/UI QA run passed; production readiness and network isolation remain unverified. The [E2B Embed transport delta](../e2b-embed-connection/specs/e2b-embed-connection/spec.md) adds AC-401–405, and [workspace compatibility](../e2b-template-workspace/specs/e2b-template-workspace/spec.md) adds AC-501–503.

| Acceptance | Feature/source plan | Tests | Evidence/status |
| --- | --- | --- | --- |
| AC-101 | byok-fm | `apps/api/src/__tests__/fm-settings.test.ts`, `apps/api/src/__tests__/credential-crypto.test.ts`, `apps/api/src/__tests__/fm-settings-db.test.ts` | Local API/DB tests; live QA key save passed |
| AC-102 | byok-fm | `apps/api/src/__tests__/fm-settings.test.ts`, `apps/api/src/__tests__/credential-crypto.test.ts`, `apps/api/src/__tests__/fm-settings-db.test.ts` | Local encryption/tamper tests; live key save observed, at-rest audit limited |
| AC-103 | byok-fm | `apps/api/src/__tests__/fm-settings.test.ts`, `apps/api/src/__tests__/credential-crypto.test.ts` | Local isolation/preflight tests; live valid and invalid key paths passed |
| AC-104 | byok-fm | `apps/api/src/__tests__/fm-settings.test.ts`, `apps/api/src/__tests__/credential-crypto.test.ts` | Local no-global-key tests; live per-user FM invocation passed |
| AC-201 | cloudru-e2b | `packages/sandbox/src/__tests__/sandbox-manager.test.ts`, `apps/api/src/__tests__/execute-task.test.ts`, `apps/api/src/__tests__/task-endpoints.test.ts`, `apps/api/src/__tests__/e2b-factory.test.ts` | Live private E2B create passed; see e2b-live-transport.json |
| AC-202 | cloudru-e2b | `packages/sandbox/src/__tests__/sandbox-manager.test.ts`, `apps/api/src/__tests__/execute-task.test.ts`, `apps/api/src/__tests__/task-endpoints.test.ts` | Live FM task and browser WebSocket events passed; see e2b-live-ui.json |
| AC-203 | cloudru-e2b | `packages/sandbox/src/__tests__/sandbox-manager.test.ts`, `apps/api/src/__tests__/execute-task.test.ts`, `apps/api/src/__tests__/task-endpoints.test.ts` | Live invalid-key failure, active cancellation and zero-after SDK inventory passed |
| AC-204 | cloudru-e2b | `packages/sandbox/src/__tests__/sandbox-manager.test.ts`, `apps/api/src/__tests__/execute-task.test.ts`, `apps/api/src/__tests__/task-endpoints.test.ts`, `apps/api/src/__tests__/fm-settings-db.test.ts` | Live 37-byte artifact download passed after task completion |
| AC-205 | cloudru-e2b | `packages/sandbox/src/__tests__/sandbox-manager.test.ts`, `apps/api/src/__tests__/execute-task.test.ts`, `apps/api/src/__tests__/task-endpoints.test.ts`, `apps/api/src/__tests__/e2b-factory.test.ts` | Local demo and distinct live QA modes verified |
| AC-401 | e2b-embed-connection | `apps/api/src/__tests__/e2b-connection-config.test.ts`, `apps/api/src/__tests__/e2b-factory.test.ts`, `apps/api/src/__tests__/task-endpoints.test.ts` | Live explicit API/proxy tunnel routing passed |
| AC-402 | e2b-embed-connection | `apps/api/src/__tests__/e2b-connection-config.test.ts` | Local unsafe-URL negative tests only |
| AC-403 | e2b-embed-connection | `apps/api/src/__tests__/e2b-connection-config.test.ts`, `apps/api/src/__tests__/e2b-factory.test.ts`, `apps/api/src/__tests__/task-endpoints.test.ts` | Live control and proxy command/file routing passed |
| AC-404 | e2b-embed-connection | `apps/api/src/__tests__/e2b-connection-config.test.ts`, `apps/api/src/__tests__/e2b-factory.test.ts` | Existing tagged template selector verified and used live |
| AC-405 | e2b-embed-connection | `apps/api/src/__tests__/e2b-connection-config.test.ts`, `apps/api/src/__tests__/e2b-factory.test.ts`, `apps/api/src/__tests__/task-endpoints.test.ts` | Health completeness tested locally; reachability observed separately live |
| AC-501 | e2b-template-workspace | `packages/sandbox/src/__tests__/sandbox-manager.test.ts` | Live fixed-path preparation passed |
| AC-502 | e2b-template-workspace | `packages/sandbox/src/__tests__/sandbox-manager.test.ts`, `apps/api/src/__tests__/e2b-factory.test.ts` | Live SDK nonzero-exit normalization and bounded repair passed |
| AC-503 | e2b-template-workspace | `packages/sandbox/src/__tests__/sandbox-manager.test.ts`, `apps/api/src/__tests__/e2b-factory.test.ts` | Live kill and zero-after inventory passed; erasure not established |
| AC-301 | web-workspace | `e2e/workspace.spec.ts` | Live QA registration, settings and task UI passed |
| AC-302 | web-workspace | `e2e/workspace.spec.ts` | Live QA save/reload and key replacement passed; model-only edit/delete verified in local browser E2E |
| AC-303 | web-workspace | `e2e/workspace.spec.ts` | Cloud.ru tokens, Russian labels, responsive and accessible controls verified locally; live QA used desktop UI |
| AC-304 | web-workspace | `e2e/workspace.spec.ts` | Local real web/API/DB demo E2E plus separate bounded live UI receipts; modes identified |

Source paths for every row: features/<feature>/06_implementation_plan.md. After each tested feature add command, exit/result, execution mode, observed behavior, changed path deviations and remaining limitations. Browser route-group paths are reviewed explicitly because the installed K2 parser rejects their valid Next.js punctuation.

Observed changes from the plan: FM settings service is `apps/api/src/services/fm-settings.ts`; SDK seam is `apps/api/src/services/e2b-factory.ts`; compiled database package is built before API startup. The test-only sandbox is controlled so output arrives after browser subscription. Regression cases cover stale responses, old sockets, terminal CAS, event caps and binary downloads.

The automatic guard checks exact acceptance/test mapping and recorded hashes; it does not prove semantic compliance by itself. Independent code review and tests are required before accepting a new baseline. Default FM/DNS egress does not establish arbitrary internet browsing. The existing tagged template, private endpoint path and one FM-backed QA task were observed live; this does not establish production reliability, complete network isolation or forensic data erasure.
