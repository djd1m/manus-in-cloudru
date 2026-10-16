# S5b architecture after QCSD author rework

PLANNED, no implementation/native acceptance. Five review reports incorporated; originating reviewer convergence pending. Step 4/5 design content complete for re-review; Step 6 remains provisional, K1/K2 not run. No canonical OpenSpec or runtime descriptor is changed by this document.

## Context and reuse

User selects runtime/default through existing compact A UI. Existing Next.js task/settings/events/download surfaces call Fastify admission, which captures Prisma-backed task identity and current personal readiness. Web availability is separate from FM readiness. Existing host TinyFish provider, account policy and immutable request receipts remain shared across Claude/Codex/OpenCode/Hermes. No new service, DB entity, ingress, provider UI or VM.

Reuse exact source seams in `02_research.md`. Current Claude-only checks at availability/admission/route/manager/reserve are broadened only to validated V4/V5/V6/V7 user variants. Historical no-web snapshots remain readable and do not gain capability. Validation/internal personal checks never receive web. Runtime-specific managed configuration digest binds supported client/policy/asset authority, not dynamic port; current observed asset changes invalidate applicable readiness naturally.

## Containers and components

```mermaid
flowchart LR
  UI[Existing task and settings UI] --> API[Fastify admission and task route]
  API --> DB[(Existing Prisma task policy receipts)]
  API --> Manager[Existing sandbox manager]
  Manager --> Native[Native runtime adapter and guarded config]
  Native --> MCP[Owned loopback maintained MCP server]
  MCP --> Relay[Bound SDK background handle and nonce relay]
  Relay --> Host[Existing host capability]
  Host --> DB
  Host --> Provider[Fixed TinyFish REST]
```

New serializers/policy changes stay focused outside the large manager; manager retains lifecycle orchestration. Reuse existing TOML/JSONC/YAML parsing and native adapters, not another config engine/stdio facade. Host provider credentials never enter guest; FM credential delivery occurs only after final active-config verification.

## Admission and launch sequence

1. Resolve explicit/default selection and current readiness using existing source/recipe identity. Apply requirements V1–V13. Ordinary optional unavailability captures no web and remains offline; required-web metadata/API/UI is explicitly out of S5b scope and never inferred from prose. Requirements record actual unknown-field refusal versus stripping without adding semantics. Stale already-bound authority refuses rather than downgrades.
2. Capture supported runtime/purpose/config/account/generation binding; task route creates host capability only for that current user variant. Host receives operator provider key. Validation variants bypass all web setup.
3. Secretless sandbox preparation stages original selected source/reference/skill bytes and runs existing native profile/source guards. Reject unmanaged recipe/project/profile MCP. Preserve normal shell init and Hermes PATH-only hook behavior.
4. Start existing relay with task deadline/background-handle ownership. Return actual loopback HTTP URL alongside preserved Claude configPath. Write only narrow native managed entry bound to this URL; keep endpoint stable for task life.
5. Re-run effective protected configuration guard AFTER controlled writes and BEFORE FM credential delivery/native dispatch. Check actual endpoint and exact allowlist, plus existing provider, source, shell/PATH, context/plugin/memory restrictions. Static digest alone cannot authorize arbitrary loopback endpoints.
6. Native initialize/list/call uses maintained HTTP MCP. Each callback creates a new relay UUID; host canonicalizes arguments, checks current authority and reserves under account row lock before fixed REST dispatch. Native JSON-RPC IDs are not receipt keys. Existing errors/results/events/artifacts flow back without fabricated IDs.
7. Cancellation/deadline/relay loss revokes capability and shuts down owned process/sandbox including late handles. Ignore late success; preserve failed/unknown charged receipts. Root verifies direct404 in every native acceptance.

## Runtime adapters and final guards

| Runtime | Controlled configuration and retained restrictions | Required causal confirmation |
| --- | --- | --- |
| Claude | Existing strict MCP invocation/configPath unchanged; same two tools | Existing S5a/Claude regression, no repeated paid REST research |
| Codex0.162.1 | TOML mcp_servers.manus_web loopback URL, enabled and required, enabled_tools exact search/fetch_content, bounded startup/tools; web_search disabled | Active supported TOML layers cannot replace endpoint/widen tools or change provider/shell/source; required connection does not fall back silently |
| OpenCode1.18.35 | JSONC remote server enabled, oauth false, bounded timeout; exact manus_web_search/manus_web_fetch_content permissions | Retain native webfetch/websearch deny, workspace/artifact permissions, active overlays and shell handoff; progress cannot extend host deadline |
| Hermes pinned observed CLI | YAML root mcp_servers, HTTP URL, tools.include exact two, resources/prompts false; admit only dynamic mcp-manus_web in existing toolset | Keep native web/search disabled and ordinary init/PATH/selected source; web citation instructions reach existing ephemeral managed prompt; no broad plugins/MCP allowance |

Post-injection tests mutate real supported native configuration files, including exact managed URL/tool policy and competing entries. Positive controls verify accepted instructions are byte-preserved. Synthetic provider and FM keys are distinct; assert only permitted FM delivery, no provider key in configs/env/relay/events/artifacts. No safe-mode/ignore-rules shortcut.

## Trust, policy and failure boundaries

Account/task limits remain existing shared authority, global4/task2 and20 search/30 URL per task. No test-only cap configuration. Provider attempt ≤30s/task remainder, no automatic host HTTP retry. Frames/output/8MiB consumed traffic bound application processing, not SDK RSS. Provider DNS/redirect behavior and remote billing after local abort remain accepted external limits. Trusted operator localhost/E2B scope is retained; nonce is relay channel binding, not new native HTTP authentication.

Native retry can reexecute with same JSON-RPC ID and fresh relay UUID. Same UUID duplicate cannot redispatch; new UUID must reserve again and may be refused by cap. Failed/unknown/reconciled/deleted-task history never refunds. A1–A4d requirements define real-DB and provider-spy evidence, not mocked atomicity.

Hermes package observation is confirmed missing mcp/httpx2 under Python3.14.8, four selected files match and cleanup404. ADR-002 compares additive locked layer versus pinned rebuild/patch chain; actual lock compatibility and preserved final patch are prerequisites. Original OCI digest is known, final E2B rootfs digest null. No full-image/native-handshake claim follows.

## Verification and presentation

Requirements V1–V13, A1–A4d and N1–N3 are the finite acceptance matrix. Manager/server/DB tests cover failures without provider spend; native tasks prove actual clients and browser artifact/download behavior. Only observed native IDs pair events; absence is counted unpaired. Retry/fallback not induced is explicitly unproven.

Task-create available wording changes only to runtime-neutral text. Existing reasons, role=alert/log, keyboard selection, source links and artifact download controls remain the presentation path; confirm stale draft retention and readable real tool errors. No broad accessibility redesign is implied. Docs/OpenSpec/evidence updates follow tests and exact-source review, with npm run docs:check; root owns publication/activation.
