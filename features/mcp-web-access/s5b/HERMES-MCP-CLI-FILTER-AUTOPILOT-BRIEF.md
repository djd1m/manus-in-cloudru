# Hermes managed MCP CLI filter repair — independent Astra brief

2026-10-18. **PLAN-GO for a new narrowly scoped corporate Autopilot GPT-6 Sol coding task. No paid/E2B task, new image, model/provider request, release or native acceptance GO.** Root must supply the exact reviewed product+documentation seed; product baseline is ab53de3e30dc93a43d040b782fe165da609e2e7c. Do not assume a branch HEAD or modify the existing frozen operational driver. Planner/reviewer GPT-6 Astra remains independent of coder.

## Newly established source cause

Root retrieved official Hermes commit818c13be1dc4fd28987e1e881a9408224afd4535 file hermes_cli/mcp_startup.py to `/tmp/s5b-pinned-hermes-mcp_startup.py`. Independent read verified14329bytes and Git blob `b1cbbb39f09b3f668192de17473efd18117db78a`, equal to the supplied pinned-tree identity. No upstream execution or live query occurred in this review.

- Pinned [set_mcp_server_filter](/tmp/s5b-pinned-hermes-mcp_startup.py:29) splits toolsets and stores names literally; no `mcp-` stripping or alias conversion. Only empty/all/* clears the filter.
- [Pending-server filtering](/tmp/s5b-pinned-hermes-mcp_startup.py:86) uses exact name membership.
- [Discovery dispatch](/tmp/s5b-pinned-hermes-mcp_startup.py:198) forwards that literal list as allowed_mcp_names.
- Pinned cached main.py:2953–2960 explicitly uses configured MCP server keys and applies this filter before discovery. cli_init_mixin.py:218–234 accepts bare configured keys before discovery and otherwise can emit an unknown-toolset diagnostic.
- Product [hermesArgv](/tmp/cloudru-manus-s5b-approval-review/packages/sandbox/src/hermes-runtime-adapter.ts:28) passes `terminal,file,skills,mcp-manus_web`; generated config key is `mcp_servers.manus_web`.

**Confirmed integration mismatch:** the product passes the post-registration registry toolset name `mcp-manus_web` where this pinned CLI's discovery allowlist expects configured server key `manus_web`. Its literal allowed-name list cannot select that configured key. This explains why the separate keyless direct-register probe could pass while real CLI launch lacked managed tools. The exact discovery implementation/alias registration must also be included in coder's immutable source trace and test: do not reinterpret passing direct register_mcp_servers as testing CLI discovery.

## Facts that remain distinct

Latest Hermes N2 task e378c29f… had no managed search/fetch callback/receipt. Its native tool_search returned total_available1 and only terminal results. Audit was readable but pending;30 polls exhausted after approximately25s and the operator interrupted the task long before its product deadline. That failed attempt remains failed N2.

The same task emitted exact `Invalid Hermes native record` / AGENT_EVENT_INVALID before tool_search. Product parser/manager latch that failure, so later successful output alone cannot turn it into a valid success. **The offending raw stdout line was discarded and is not known.** Unknown-toolset warning is a plausible mechanism, not proven to be that exact line. Do not claim this byte provenance or suppress all invalid stdout. Correct invocation may eliminate the warning; tests must establish structured output on the corrected path. If contamination persists, identify the actual pinned source and exact emitted bytes before proposing a separate narrow fix.

Three native N1 and Codex/OpenCode N2 already accepted remain intact; no reruns are part of this task.

## Coding scope and invariants

1. Change only the web-enabled Hermes CLI selector from `terminal,file,skills,mcp-manus_web` to **`terminal,file,skills,manus_web`**, the exact configured key, subject to causal pinned startup test. Keep the config server key and tool registry/native event names unchanged: `manus_web` is discovery selection; `mcp-manus_web` remains registered toolset identity where the pinned implementation uses it; `mcp__manus_web__search/fetch_content` remain native tool names. Do not globally replace these strings.
2. Preserve exactly one owned loopback server and search/fetch_content include list, resources/prompts false, no server aliases or wildcard/all, native web/search disabled. No foreign/project MCP profile, plugin, bypass flag, shell privilege, global approval change or external config is added. Guard's existing config shape stays authoritative; change guard only if demonstrated required for the corrected selector contract.
3. Bump **Hermes-only webMcpConfigDigest** to represent the corrected discovery/launch policy. Old Hermes web bindings must refuse rather than silently gain the new launch behavior. Claude/Codex/OpenCode digests remain byte-identical (including approved Codex v2). Do not change offline Hermes argv/adapter/parser versions or observed image/helper identities merely to force readiness churn when their offline semantics/bytes remain unchanged. No readiness seed/transplant.
4. Leave provider/ledger/API/schema, audit module, image packaging, launcher/configurator and operational observer untouched unless a causal test demonstrates a separate necessary change; report such scope expansion before implementation. No per-task install or new VM/image upgrade is part of the minimal fix.

Exact expected product targets:
- packages/sandbox/src/hermes-runtime-adapter.ts
- packages/sandbox/src/mcp-relay.ts

Existing test targets:
- packages/sandbox/src/__tests__/hermes-runtime-adapter.test.ts
- packages/sandbox/src/__tests__/hermes-manager.test.ts (replace its current incorrect emitted-argv assertion; do not rename registry expectations)
- packages/sandbox/src/__tests__/managed-web-manager-matrix.test.ts
- packages/sandbox/src/__tests__/hermes-profile-guard.test.ts
- packages/sandbox/src/__tests__/hermes-event-parser.test.ts
- apps/api/src/__tests__/web-capability-db.test.ts
- apps/api/src/__tests__/hermes-runtime-db.test.ts

Proposed additional test target, include in measured scope after source-name census: packages/sandbox/src/__tests__/hermes-cli-mcp-filter.test.ts, plus a minimal explicitly named pinned upstream fixture only if the test harness requires one. Record upstream commit/path/blob and license/provenance; do not copy an unverified cache or rewrite the upstream function into a fake “equivalent” test implementation.

## Causal tests and required evidence

**F1 pinned CLI selection, before/after.** Execute the pinned real set_mcp_server_filter plus relevant startup/discovery selection logic with the actual generated argv/config. Old `mcp-manus_web` leaves configured manus_web excluded; corrected `manus_web` admits only that server, not an extra configured foreign server. No all/* fallback. Use actual unmodified pinned functions, not source substring asserts or a duplicated filter. Include exact upstream allowed-name filtering/alias resolution. This keyless isolated seam test can be written and run inside the Autopilot task before/alongside the two-line product change.

**F2 full CLI boundary.** With accessible exact pinned Hermes CLI, actual generated managed config/HERMES_HOME/launcher-equivalent environment and maintained local MCP server, run the full chat startup against deterministic local fake model transport and fake host responses. Observe initialize+tools/list exactly search/fetch_content and real native tool callbacks. Old configuration is the red control; new configuration must pass. Capture protocol stdout separately from stderr, feed actual stdout through the production parser and require a successful terminal event/no AGENT_EVENT_INVALID. No paid credentials, provider network or generic SDK/direct register shortcut. A direct registry test is supplementary, never sufficient for this gate.

**F3 security and lifecycle regressions.** Exact valid profile/control; foreign sibling, changed owned endpoint, widened tool include, resources/prompts, native web/search and project/env redirection refuse before FM dispatch. Offline/personal validation launches contain neither managed selector nor binding/relay. Original selected source/reference/PATH/environment and two-read/cleanup product behavior stay unchanged. Tests fail if old emitted CLI selector is restored; merely updating a string expectation is insufficient.

**F4 Hermes authority digest.** Real PostgreSQL test: old-v1 Hermes web digest in both stored otherwise-valid executing snapshot and host binding, correct owner/bundle/generation/account/deadline and positive spare quota -> stale_task, zero new transport/receipt/spend and immutable historical rows. New matching digest positive reaches one accounted fake transport callback. Real authorizeRuntimeLaunch explicit/default captures current digest. Manager old digest fails before sandbox creation. Other runtime digest exact values unchanged. No mocked transaction or seeded production readiness.

**F5 stdout discipline.** Keep malformed/oversized native records failing. Test full corrected CLI startup produces only supported structured stdout, or expose the precise static offending startup emission and propose its narrowly bounded correction. Do not ignore every non-JSON line, reset failed terminal state, hide agentError, trim arbitrary warnings or fabricate a model success. If stdout cause is eliminated as a consequence of corrected selector, document only the observed test evidence; do not retroactively identify the historical discarded line.

## Does full CLI proof have to precede starting coding?

**No separate live/keyless operation is required before authoring the minimal fix.** Pinned source now proves the selector-domain mismatch, so root may dispatch this bounded coding task immediately. The keyless full CLI reproduction is a required test/qualification deliverable inside that task, not a reason for another paid app attempt. The coder should establish F1's causal red control before claiming the implementation works, and F2 before claiming full CLI integration is verified.

If the exact runtime/dependencies are unavailable in Autopilot's local environment, return source/F1/F3/F4 evidence and clearly mark F2 UNVERIFIED; do not widen privileges, use a newer binary, silently install packages in a task guest or substitute fake CLI events. Root can then separately review a bounded keyless actual-CLI qualification using already accepted image/software. That operation needs its own exact-byte plan and is **not authorized by this brief**. Paid Hermes N2 remains NO-GO until F2 and structured-stdout gates close.

## Independent gates and handoff

New focused corporate Autopilot GPT-6 Sol task, exact root-published seed. Read AGENTS.md, code-impl/code-critic and current S5b requirements/ADR/plan; root appends this newly discovered defect to measured requirements/targets and reruns actual K2 before dispatch. Preserve all earlier source-QE conditions and failed native evidence. No local product coding by root.

Return exact SHA/tree/path list, pinned source/blob trace, old/new filter/control results, actual full-CLI stdout/catalog/callback proof or explicit blocker, executed/skipped counts and unchanged other-runtime digest/source identities. Independent Astra reviews implementation and tests. Root runs typecheck/build/API/sandbox/MCP/web, real DB and complete local MCP browser plus affected Hermes regression suites on exact source; no counts or green claims borrowed from ab53. Reprepare retained QE lineage with honest structural delta and originating verifications. Only then prepare operational continuation.

Operational audit-capture polling remains a **separate** root driver repair: explain count versus elapsed cutoff and preserve original120s/product deadline, exact audit bytes and copy semantics; no paid retry justified solely by longer polling. Once product full-CLI registration/structured-stdout controls and bounded observer are verified, a separately reviewed single Hermes valid N2 task may use current20task/5check/6receipt/spend3/3 baseline, cumulative user13→14 and remaining1search+1URL. That is conditional planning only; no additional check, positive rerun, refund/reset or automatic replacement is granted here.

No release/native completion claim follows from this brief. Previous diagnostic source hypothesis is refined to a proven literal selector mismatch; historical stdout's exact origin remains unproved.
