# S5a concrete implementation plan — Claude web vertical

Inputs read: 01_requirements.md; 02_research.md; 03_adr/001-use-rest-behind-task-mcp-relay.md; 03_adr/002-reserve-budgets-and-state-provider-trust.md; 03.5_quality_risks.md; 04_domain_model.md; 05_architecture.md; OPERATIONAL-POLICY.md; S5A-AUTOPILOT-BRIEF.md; accepted S4b74f3 product integrated into the main working tree atop7f99b97. Exact source fingerprint and gate outputs: evidence/. Published-head binding/root independent plan GO still required before dispatch.

Tier XL: shared contracts/DB/API/provider transport/sandbox MCP/UI and more than30 source/test/build targets. Reuse existing ADR-001/ADR-002; no new architecture. Only Autopilot GPT-6 Sol codes; independent Astra review and root local/live validation. S5a implements Claude part of FR-7; remaining three runtime web adapters are explicitly S5b after OpenCode/Hermes, not silently claimed complete.

## Task DAG

- TASK-1: FR-1, FR-2, FR-4, FR-5, NFR-1, ADR-001, ADR-002; implement strict web schemas and optional v4 user binding, account-policy/request-receipt models and additive migration. Preserve historical snapshots and old Codex decoding; reject web binding on personal probes/non-Claude. Lock account row for indexed receipt sum/reserve with stable account/task identity, unique generation/request ID and retained units across deletion/rotation/restart. Tests web-capability-contracts.test.ts and web-budget-db.test.ts prove A1/A2/A3/A4, exact20/30 and100/100, concurrent owners, duplicates/conflicts and no reset/replay. Reuse owner/task lifecycle; no independent counter/token/queue stack.
- TASK-2: FR-1, FR-3, FR-4, FR-5, FR-6, NFR-1, ADR-001, ADR-002; implement operator policy and fixed TinyFish REST adapter/service after TASK-1. Public HTTPS-only canonical URLs/fragment removal, exact2operations and no search.fetch; host-only key and fixed endpoints, no redirect/implicitretry. Full body natural EOF <=1MiB/30s/task remainder; nullable/partial results, bounded escaped response and honest retrievedAt/truncation. Tests tinyfish-provider.test.ts and web-capability.test.ts prove A1/A4/A5/A6 via local HTTP fixtures, error/abort/timeout/oversize/redirect, synthetic secret exclusion, reservation-before-attempt and cancellation. Host does not directly fetch targets; external provider DNS/redirect boundary remains explicit.
- TASK-3: FR-1, FR-2, FR-6, NFR-1, ADR-001; after TASK-1 expose SDK2.46.1 typed background handle and build standalone maintained-library guest server. Pinned SDK1.30.0/Node>=18 and direct esbuild0.28.2; no guest npm. Implement exactly2tools with stateless StreamableHTTP/direct JSON, bounded loopback Host/Origin/body, frames/cumulative transport, serialized writes, revoked generation/late handles and actual SDK retained-output teardown. Tests mcp-relay.test.ts, web-mcp-server.test.ts and e2b-factory.test.ts prove A1/A2/A5/A6/A7 with real MCP client/server and chunk/EOF/flood/stop behavior, no provider call.
- TASK-4: FR-2, FR-6, FR-7, FR-8, NFR-1, ADR-001, ADR-002; after TASK-2/TASK-3 wire captured task binding through actual authorization/repository/executeTask and manager. Native Claude managed MCP config and native WebSearch/WebFetch denial; preserve source/recipe/cwd/PATH/profile/identity, parser results, artifacts and cleanup. Exclude personal/syntax/preparation/Codex. Tests claude-runtime-adapter.test.ts, sandbox-manager.test.ts, execute-task.test.ts, runtime-launch.test.ts and web-capability-db.test.ts prove A1/A2/A6/A7 and active task/cancel races, complete-body results and historical offline tasks. No provider/Prisma code in manager or duplicate lifecycle.
- TASK-5: FR-7, FR-8, NFR-1, ADR-001; after TASK-4 add Russian availability/reason to existing owned runtime/task UI and bounded native source/result rendering. Exactly one API-backed Claude web browser scenario exercises actual protocol calls, user-visible results/artifact, unsupported Codex reason and interrupt. Tests task-create-dialog-web.test.tsx, task-event-item-web.test.tsx and e2e/mcp-web.spec.ts prove A1/A6/A7; no mock-inserted success citations, new wizard or native fallback. Explicit research/browse state must be truthful; no prompt-text classifier.
- TASK-6: FR-1, FR-2, FR-3, FR-4, FR-5, FR-6, FR-7, FR-8, NFR-1, NFR-2, ADR-001, ADR-002; after TASK-5 run exact-head API/DB/sandbox/web/build/typecheck/default and S3/S4a/Codex regressions, packaged asset outside repo-cwd and dedicated MCP browser gate. Independent returned-code review then root scoped real Claude search+fetch→native results→cited download and cancel/error/cleanup404, A1/A2/A3/A4/A5/A6/A7. Refresh tested OpenSpec/manifest/evidence only after real outcomes; docs:check/docsrecord. Keep original prerequisites as prerequisites; full4 web and arbitrary plugins unaccepted.

## Names, reuse and constraints

New public symbols scheduled for K1: WebToolInputSchema, WebToolResultSchema, TaskWebBindingSchema, TaskWebBinding, WebCapabilityPolicy, loadWebCapabilityPolicy, reserveWebRequest, settleWebRequest, reconcileWebRequests, createTinyFishProvider, createTaskWebCapability, getWebAvailability, WebRelayHandle, SandboxBackgroundHandle, startTaskMcpRelay, webMcpAssetBytes, webMcpAssetDigest. New modules/scripts: web-capability-contracts, web-policy, web-budget, tinyfish-provider, web-capability, mcp-relay, web-mcp-server, build-web-mcp-asset. Model names WebProviderAccountPolicy/WebRequestReceipt are additionally checked against actual Prisma source. Any coder-added public name/module requires renewed K1 before adding it. No new CLI command.

Reuse authorizeRuntimeLaunch, runtimeIdentityMatches, TaskRepository, executeTask, SandboxManager, makePrivateSandboxFactory, withinDeadline, existing native parsers/event/UI/artifact ownership and copy-sandbox-asset build. Native CLI remains ordinary shell/file capable; exactly2 refers to web MCP tools. No second HTTP gateway, bearer issuer, provider wallet, guest key, VM/public ingress, per-task dependency install or silent fallback. Policy caps/limits from OPERATIONAL-POLICY apply literally. Existing SDK stdout retention must be measured/bounded, not hidden by callback caps. Historical task decoder and source/profile security remain intact. Do not edit current S4 evidence baselines to fake S5 acceptance.

Candidate targets become implementation scope below; root may narrow after independent review, and a material addition needs plan/name refresh. Managed MCP bundle is a generated build artifact, not a hand-maintained source twin. Evidence files/docs are root-owned after implementation tests.

EXPECTED_CODE_TARGETS:
- packages/shared/src/web-capability-contracts.ts
- packages/shared/src/__tests__/web-capability-contracts.test.ts
- packages/shared/src/harness-contracts.ts
- packages/shared/src/index.ts
- packages/db/prisma/schema.prisma
- packages/db/prisma/migrations/20261015000000_web_capability/migration.sql
- apps/api/src/services/web-policy.ts
- apps/api/src/services/web-budget.ts
- apps/api/src/services/tinyfish-provider.ts
- apps/api/src/services/web-capability.ts
- apps/api/src/services/runtime-admission.ts
- apps/api/src/services/task-repository.ts
- apps/api/src/services/execute-task.ts
- apps/api/src/services/e2b-factory.ts
- apps/api/src/routes/personal-runtime.ts
- apps/api/src/config.ts
- apps/api/src/app.ts
- apps/api/src/__tests__/web-budget-db.test.ts
- apps/api/src/__tests__/web-capability-db.test.ts
- apps/api/src/__tests__/tinyfish-provider.test.ts
- apps/api/src/__tests__/web-capability.test.ts
- apps/api/src/__tests__/e2b-factory.test.ts
- apps/api/src/__tests__/execute-task.test.ts
- apps/api/src/__tests__/runtime-launch.test.ts
- packages/sandbox/src/mcp-relay.ts
- packages/sandbox/assets/web-mcp-server.ts
- packages/sandbox/src/sandbox-manager.ts
- packages/sandbox/src/claude-runtime-adapter.ts
- packages/sandbox/src/index.ts
- packages/sandbox/src/__tests__/mcp-relay.test.ts
- packages/sandbox/src/__tests__/web-mcp-server.test.ts
- packages/sandbox/src/__tests__/claude-runtime-adapter.test.ts
- packages/sandbox/src/__tests__/sandbox-manager.test.ts
- packages/sandbox/package.json
- scripts/build-web-mcp-asset.mjs
- scripts/copy-sandbox-asset.mjs
- package.json
- package-lock.json
- .env.example
- apps/web/src/types/api.ts
- apps/web/src/lib/api-client.ts
- apps/web/src/components/runtime-settings-a.tsx
- apps/web/src/components/task-create-dialog.tsx
- apps/web/src/components/task-execution-picker.tsx
- apps/web/src/components/task-event-item.tsx
- apps/web/src/components/task-create-dialog-web.test.tsx
- apps/web/src/components/task-event-item-web.test.tsx
- e2e/fixture-server.ts
- e2e/mcp-web.spec.ts
- playwright.mcp-web.config.ts
