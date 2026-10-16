# S5b research and reuse inventory

PLANNED; local cached primary-source inspection, no paid research or native invocation. Source baseline is pinned in `00_complexity_assessment.md`. The earlier independent `/tmp/manus-s5b-plan-draft.md` is input, not a dispatch authority.

## Codebase patterns and reuse map

| Existing path and anchor | Reuse / necessary delta |
| --- | --- |
| `packages/shared/src/web-capability-contracts.ts:3` | Reuse strict TaskWebBindingSchema; add optional binding to V5/V6/V7 user snapshot contracts; validation-purpose refusal |
| `apps/api/src/services/web-policy.ts:37` | Current Claude-only availability; qualify supported runtime and actual asset/client prerequisite |
| `apps/api/src/services/runtime-admission.ts:95` | Current Claude-only capture; align with availability and runtime-specific config digest |
| `apps/api/src/routes/tasks.ts:142` | Current V4-only host creation; dispatch by supported snapshot + user purpose |
| `apps/api/src/services/web-budget.ts:8` | Preserve atomic account lock, owner/current binding checks and receipt uniqueness; broaden only verified runtime variants |
| `packages/sandbox/src/mcp-relay.ts:13` | Existing owned background handle; return actual loopback URL, retain Claude configPath and teardown |
| `packages/sandbox/src/mcp-relay.ts:10` | Existing fixed Claude digest must distinguish native managed configuration policy |
| `packages/sandbox/src/sandbox-manager.ts:152` | Current V4 extraction; bounded orchestration and secretless preparation stay here; native serialization belongs outside manager |
| `packages/sandbox/src/sandbox-manager.ts:431` | Current guards precede relay; new flow needs final guard after controlled web config injection, before FM key/dispatch |
| `packages/sandbox/src/{codex,opencode,hermes}-profile-guard.ts` | Existing TOML/JSONC/YAML parsers and protected layered-config checks; narrowly extend, no replacement |
| `packages/sandbox/src/harness-preparation.ts` | Shared profile/source/recipe preparation; retain no-key/no-provider validation and reject unmanaged MCP |
| `packages/sandbox/src/{codex,opencode,hermes}-runtime-adapter.ts` | Existing native invocation/events; Hermes exact toolset and prompt seam need change |

## Pinned external facts

The primary URLs and commit/tag anchors are recorded in `../S5B-PINNED-PREREQUISITES.md`. Local cached counterparts inspected: `/tmp/s5b-codex-mcp-types.rs`, `/tmp/s5b-codex-client.rs`, `/tmp/s5b-codex-http-retry.rs`, `/tmp/s5b-opencode-mcp-config.ts`, `/tmp/s5b-opencode-mcp.ts`, `/tmp/s5b-opencode-catalog.ts`; Hermes expected818c13 `/tmp/s4d-tools_mcp_tool{,_config,_registration,_transport}.py` and `/tmp/s4d-pyproject.toml`.

Codex0.162.1 supports HTTP URL entries, exact enabled_tools, required connection startup and disabled native search. Session-expired404 can reinitialize and replay tools/call; host deadline/accounting remains authoritative. OpenCode1.18.35 source53d1eabb61e21162157817bf677da0a4ad3332e3 supports remote URL/OAuth-off, StreamableHTTP→SSE fallback and generated names `manus_web_search`/`manus_web_fetch_content`. Its progress can reset client timeout; set explicit native budgets and retain absolute host deadline.

Hermes source supports root mcp_servers, URL HTTP, tools.include, resources/prompts disabling and dynamic mcp-manus_web toolset. Cached source extra pins include mcp2.0.0/httpx2 2.7.0/starlette1.3.1, but no operational lock is asserted. Import fallback and HTTP/SSE transport code are present. Fresh keyless receipt confirms Python3.14.8, absent mcp/httpx2, four matching MCP source files and cleanup404. Actual native handshake remains unobserved; the four files do not attest an entire image.

## Library evaluation and recommendation

Reuse maintained shipped server SDK1.30.0 and each native client's existing MCP client. OpenCode source pins SDK1.29.0: protocol compatibility must be tested, not inferred from similar versions. New stdio facade has simple client transport but duplicates lifecycle; host gateway simplifies direct HTTP yet adds unsupported deployment/auth boundaries. Existing relay therefore minimizes new behavior while keeping protocol ownership in maintained libraries.

## Anti-patterns and remaining facts

Do not relax all MCP/plugin controls, impersonate native MCP over envelope stdin, trust cached catalog as liveness, claim zero native retry, install packages per task, reset receipts, or seed readiness. Actual historical packaging source and parent/patch lineage are identified in ADR-002 from the read-only packaging handoff; they are outside the product repo. The generic `e2b-template/e2b.Dockerfile` is not that recipe. Actual parent uv.lock remains unobserved; no invented Docker target is authorized.

Remaining: actual parent lock qualification/new locked build identity; actual three native handshakes/events/errors/tool names; root persisted QA baseline and published plan seed. Local tests can resolve configuration/authority correctness, not these operational facts.
