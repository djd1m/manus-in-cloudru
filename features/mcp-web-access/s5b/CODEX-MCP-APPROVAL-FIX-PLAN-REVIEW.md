# Codex managed MCP approval — independent product fix plan

**PLAN-GO for a narrowly scoped repair through a NEW corporate Autopilot GPT-6 Sol task; NO-GO for declaring the installed native approval path fixed or spending another QA admission yet.** Planner/reviewer: GPT-6 Astra. This report changes no product code, services, keys, quotas or operational bindings. No model/provider/E2B calls performed. Memory recall, existing code-impl/code-critic principles, current product source and official OpenAI documentation informed the decision. TinyFish was not invoked because this assignment excludes provider calls; documentation was read via the web tool.

## Observed defect and evidence boundary

Root reports the genuine Codex positive task on accepted6ae invoked managed search/fetch with valid shapes and received `MCP tool call requires approval, but approval policy is never` for both. It completed with cleanup404, captured the real first-handshake audit and byte-exact989B operator copy, but produced no returned web source/result and zero provider receipts. Treat it as failed web acceptance, not a provider outage or success based on completed task status. Preserve its original source, task/events, receipts, audit and cleanup evidence.

Product source has global `-c approval_policy=never` in codexArgv, an exact owned loopback server/required=true/enabled_tools two-name profile, and no MCP approval-mode entry. The error is consistent with that missing tool-specific authorization. This is an inference from observed error plus source, not proof that merely adding a documented key fixes the pinned binary.

Current [official MCP documentation](https://learn.chatgpt.com/docs/extend/mcp?surface=cli) and [configuration reference](https://learn.chatgpt.com/docs/config-file/config-reference) expose server defaults and per-tool approval settings with auto/prompt/writes/approve values. They establish the available current configuration surface, not compatibility with an installed version.

Existing source cache `/tmp/s5b-codex-mcp-types.rs`, attributed by S5B-PINNED-PREREQUISITES.md to rust-v0.162.1, has SHA-256 `9e4f9013a9a93185378a7ede284d3e9a68a7006c8ec4b2718e418a4867d4bb0b`: AppToolApproval includes Approve; McpServerToolConfig.approval_mode exists at83; McpServerConfig.default_tools_approval_mode at280 and tools map at304. Its restrict_to applies the stricter policy when requirements impose restrictions. This supports a candidate fix but does not prove effective decision behavior of the deployed executable. Revalidate exact tag/commit provenance and native executable identity before relying on the cache. Do not upgrade Codex or silently substitute a newer local binary.

## Decision and accepted risk

Prefer **exact per-tool approval overrides**, with no server-wide approval default:

```toml
[mcp_servers.manus_web.tools.search]
approval_mode = "approve"

[mcp_servers.manus_web.tools.fetch_content]
approval_mode = "approve"
```

Use this only if exact0.162.1 source and native qualification establish that approve grants these calls without an interactive prompt under global never. Keep global approval_policy=never, workspace sandbox/paths, native web_search=disabled, unchanged model/gateway/auth, required owned endpoint and exact enabled_tools=[search,fetch_content]. The host capability/URL validator/ledger remain the authoritative bounds on requests and spend.

Why this shape: per-tool authorization names the intended capability directly and does not make newly added server tools automatically approved. A server default approve under an exact allowlist would have the same currently exposed set, but it is less explicit and can broaden if a future allowlist changes. Avoid both settings simultaneously; avoid global approval-policy changes, auto-review, bypass flags, user profile edits, fabricated readOnly annotations, plugin permissions or native web enablement. Tool annotations are descriptive and must not be falsified to bypass approval.

Accepted downside: the two selected managed tools may dispatch automatically and spend the already-authorized account allowance or disclose the user query to the configured provider; no per-call human approval is possible in this headless run. That is the intended existing managed-web product capability, bounded by ownership/account policy/task caps/host SSRF rules. This does not authorize arbitrary MCP servers/tools, shell privileges, uploads or other integrations. If managed requirements independently force prompts, fail closed and report the incompatibility; do not override enterprise policy. Reconsider only if pinned Codex cannot support this narrow mechanism or actual native qualification disproves its semantics.

## Work and ownership

**TASK-10 — Pin approval resolution (S5B-FR-2/3, S5B-NFR-3/4).** Autopilot coder reads the exact0.162.1 config schema and effective tool-approval decision code behind the observed error, including per-tool/server precedence, policy never and managed requirement intersection. Record immutable source references and executable version/hash. Schema parsing alone is insufficient. A supported keyless local native integration using a deterministic fake model/owned MCP host may exercise the actual CLI gate; do not invent a nonexistent “invoke tool” CLI command or substitute a generic MCP SDK. If no such source-backed path exists, record that limitation for root's separately bounded E2B smoke. Stop rather than widening privileges or upgrading binaries.

**TASK-11 — Serialize, guard and bind (S5B-FR-1/3, S5B-NFR-1/3).** Extend the Codex branch of existing managed-web-profile.ts with only the two overrides, using existing semantic TOML parser/stringifier. Extend codex-profile-guard.ts exact managed map to require exactly those tools/approval fields and values. Retain full server-name cardinality; reject extra per-tool entries, wildcard/default escalation, wrong endpoint, missing override, altered mode, widened allowlist, native-web flags and project/profile overrides. Run guard after injection and before FM-bearing dispatch. Do not add a second approval registry or modify shell/global policy.

Update the existing **Codex-only webMcpConfigDigest** semantic version/input in mcp-relay.ts to bind this approval contract. Existing stale captured Codex web snapshots must refuse under the existing digest checks; do not silently enrich old snapshots or rebase their authority. Other runtime and Claude digest values remain byte-identical. Trace admission→manager→reserve consumers and test stale old digest/new matching digest. No schema migration is needed. The offline CLI argv/adapter version and image identity need not change when their semantics/bytes remain unchanged; do not manufacture an asset change or new image build. Fresh readiness checks are required only if the actual existing identity contract changes—never seed success.

**TASK-12 — Causal local tests (S5B-FR-2/3/4/8, S5B-NFR-1/4).** Autopilot adds tests in existing guard/profile/manager/runtime-adapter suites: a valid owned two-tool profile passes; each missing/changed mode, third tool, wildcard entry, server-default override, foreign sibling server and supported project/config layer mutation rejects before native FM dispatch, host call/reservation and artifact persistence. Assert global never/native-web disabled and source/PATH bytes remain intact. Include compact single-quoted TOML, roundtrip serialization and ordinary offline/validation tasks with no managed overrides. Existing secret sentinels remain separate and provider secrets stay host-only. Add actual runtime admission/reservation stale-digest tests with otherwise valid authority, preserving ledger history. Guard unit mocks establish guards only, not that native Codex grants tools.

Native causality oracle: old native config yields the same approval error and zero host callback; patched exact config exposes only two tools and actual CLI reaches both callbacks without that error. A third tool remains unavailable, and upstream managed prompt requirements remain restrictive. Deterministic fake model/provider may supply non-paid local results, but the **approval gate must be the pinned real Codex implementation**. If this exact integration cannot run locally, explicitly leave it open until root qualification; do not claim parser/schema or fake CLI events close it.

**TASK-13 — Root validation and operational acceptance (S5B-FR-2/5/6/8, S5B-NFR-3/4).** Independent Astra reviews returned exact source before root integrates. Run canonical API/sandbox/MCP/web tests, real DB runner, typecheck/build, changed profile/digest cases and existing local MCP browser gate; preserve other runtime regressions. Reprepare the same QE lineage with new measured scopes and author delta; keep historical audit/runner/API conditions and failed live evidence. Scope source GO separately from native GO.

Root prepares a newly bound QA run on the **existing pinned Codex E2B image** with patched host software/profile, original retained user/account/history, fresh absolute deadline and cleanup404. Establish actual effective approval config before FM where possible, then a NEW valid-only task with actual native search/fetch callbacks/results, task-local immutable handshake evidence, returned source/artifact UI download and real cleanup. Retain the earlier observed Codex invalid-port host error/zero reservation as separate error-path evidence; do not insert an invalid call into the new ordinary research task. Preserve global never, ownership and host-only provider key. No new VM, image rebuild, provider account, package installation or alternative model/provider.

Before any new task, reconcile used personal/user admission counts and provider receipts, including this failed Codex task. Zero provider receipts does **not** refund its app admission. The six-task and subsequent task ceilings are internal review limits, not numerical limits imposed by the owner; root must use a separately reviewed bounded cumulative continuation, preserving +3/+3 provider allowance and history; no automatic retry/reset. The owner's existing instruction to complete this work autonomously does not require another user approval for that bounded continuation. Never reset/recreate the QA account, delete history, transplant readiness or refund failed/unknown charges to make the next run appear free. This plan grants no extra paid call or replacement task.

## Exact expected product/test targets

- packages/sandbox/src/managed-web-profile.ts
- packages/sandbox/src/codex-profile-guard.ts
- packages/sandbox/src/mcp-relay.ts
- packages/sandbox/src/__tests__/managed-web-profile.test.ts
- packages/sandbox/src/__tests__/codex-profile-guard.test.ts
- packages/sandbox/src/__tests__/codex-runtime-adapter.test.ts
- packages/sandbox/src/__tests__/managed-web-manager-matrix.test.ts
- packages/sandbox/src/__tests__/mcp-relay.test.ts
- apps/api/src/__tests__/web-capability-db.test.ts (stale/matching Codex config authority)
- Existing runtime-admission tests/fixture only where needed to trace new digest capture; no production API behavior change intended.

codex-runtime-adapter.ts is an inspected invariant, not an intended code change. Any additional pinned native harness fixture must be justified and added to the explicit measured targets before implementation; no unrelated runtime changes.

## Documentation / handoff gates

Root amends current S5b requirements/06plan with the failed native symptom, narrow approval decision, TASK-10–13 dependencies and exact testable obligations; add a short accepted ADR amendment if current ADR001 policy text needs clarification. Re-run existing K2 checker on actual amended plan with requirement/task-line coverage and retain output; do not claim this standalone review is a K2 run. Perform K1 name census for any new exported names (none needed for the minimal implementation). Preserve the first-handshake audit scope. OpenSpec/doc evidence changes only after actual tests, then npm run docs:check; later native evidence must distinguish completion-with-approval-errors from successful web access.

Use a NEW focused corporate Autopilot task, seeded from root's exact accepted source plus reviewed plan amendments, coder GPT-6 Sol. This isolates a newly discovered native product defect from the closed audit repair task and its receipts. Do not resume an old branch with an assumed HEAD, squash away the failed acceptance or let a local coder implement it. Existing infrastructure/connector can be reused; task ownership and exact seed are fresh. Return exact commit/tree, changed targets, executed/skipped gate counts, pinned-version proof and remaining qualification gaps. Astra remains independent planner/reviewer.

Final verdict: scoped PLAN-GO for the exact-two-tool approach and work above; implementation choice is conditional on the pinned policy-resolution proof. Current installed Codex support/behavior and a successful paid/native rerun are **not yet established** by this review.
