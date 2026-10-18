# ADR-001: Reuse the owned loopback relay for native managed web

## Status

proposed — reversible before implementation; revisit if a pinned native client cannot interoperate with the maintained HTTP server or deployment trust expands beyond the accepted localhost pilot.

## Context

Accepted S5a owns a guest HTTP MCP server, background SDK handle and host accounting/provider service. Its stdin/stdout is a nonce/request-envelope protocol, not native MCP stdio. Codex/OpenCode/Hermes already have native HTTP MCP support, but current product admission and guards intentionally permit web only for Claude. S5B-FR-1 through S5B-FR-6 and S5B-FR-8 require coherent capability authority across those seams.

## Decision Drivers

1. D1 high: retain one task lifecycle, host-only provider credentials and durable quota authority.
2. D2 high: preserve native configuration restrictions while admitting exactly two managed tools.
3. D3 medium: minimize new transport and operational dependencies.

## Considered Options

| Option | Strengths | Costs |
| --- | --- | --- |
| Native HTTP → existing loopback server/SDK relay | Reuses tested host lifecycle and maintained MCP protocol; no new ingress | Three native configuration formats and client reconnect semantics need qualification |
| Add native stdio facade over existing relay | Native stdio available; avoids client HTTP fallback differences | Additional server/facade/session owner, packaging and teardown paths |
| New host HTTP gateway | Familiar HTTP troubleshooting and direct SDK-independent requests | New ingress/trust/auth/revocation deployment; conflicts with accepted pilot boundaries |

## Decision

Use the existing `startTaskMcpRelay` HTTP server and return its actual loopback URL alongside existing Claude config material. Extend `webMcpConfigDigest` to identify supported runtime-specific managed policy without binding the ephemeral port. Extend `TaskWebBindingSchema` usage to current V5/V6/V7 user snapshots, preserving historical no-web reads and strict runtime/purpose authority. Each native guard must recognize only the generated owned entry and exact allowlist after secretless preparation, before FM key delivery. Do not point native stdio at relay stdin.

Use Codex0.162.1 TOML `mcp_servers.manus_web` with connection readiness/required startup, exact enabled tools and native search disabled; OpenCode1.18.35 JSONC remote MCP with OAuth off and exact managed permissions; Hermes qualified pinned client's YAML root MCP server and exact `mcp-manus_web` toolset, keeping native web/search disabled. Preserve native events/errors and optional IDs honestly.

## Rationale

D1: shared host reservation and cleanup remains the authority; neither guest nor native retry may bypass it. D2: controlled serialization plus final semantic guards retains restricted profiles. D3: the stdio facade's compatibility benefit does not outweigh duplicate protocol ownership; gateway operability does not justify new infrastructure for this pilot.

## Consequences

Positive: one upstream provider adapter, durable ledger and cancellation owner across four runtimes.

Accepted downsides: native reconnect/replay may reexecute a tools/call even with the SAME native JSON-RPC ID. Each server callback allocates a fresh relay UUID and may spend another admitted unit. Only identical task+generation+relay UUID is deduplicated; universal exactly-once upstream behavior is not promised. HTTP fallback/startup compatibility needs actual native tests. Existing SDK-memory and external-provider DNS/redirect limits remain accepted; no hard RSS or remote abort guarantee.

Follow-up: ADR-002 separately controls the Hermes image prerequisite. After-action owner: root/operator and independent reviewer; review one month after acceptance or at trust expansion.

## Confirmation

Method: causal guard/manager tests, actual maintained MCP protocol tests, real PostgreSQL races and bounded native app/browser acceptance.
Monitoring: existing task events/errors and durable receipt outcomes; review unavailable/cancel/unknown counts per runtime.
Success metric: exactly two managed tools; zero guest provider keys; no reservation for validation, stale authority or duplicate relay UUID; all three added native flows produce cited downloads and direct cleanup404.
Owner: Autopilot implements tests, independent Astra verifies source/local evidence, root operates native acceptance.
Load-bearing property: only a current user task's owned runtime/config capability may reserve and dispatch; final native guard must prevent configuration escape before FM dispatch.
Required automated checks (planned test titles): `rejects unmanaged MCP before native dispatch` in `packages/sandbox/src/__tests__/sandbox-manager.test.ts`; `enforces web authority across runtime snapshots` in `apps/api/src/__tests__/web-capability-db.test.ts`; `shares caps across native runtimes and replay` in `apps/api/src/__tests__/web-budget-db.test.ts`; protocol regression in `packages/sandbox/src/__tests__/web-mcp-server.test.ts`.

## Shift-left analysis

Risk HIGH: a permissive runtime branch can escape accounting. Mitigation: all actual snapshot/manager branches tested, not just schema helpers; real DB transaction preserved. Under load, reject above global4/task2; deadline or unavailable provider returns tool error without refund/retry. Native client failure revokes relay and task cleanup runs. Isolated maintained-server/fake-host tests are possible but cannot prove native interoperability.

BDD: Given an owned Codex task with generated config, when a recipe replaces its MCP endpoint before final guard, then fail before FM dispatch and provider reservation. Given OpenCode session fallback or Codex replay, when a new relay UUID reaches host, then reserve under the same account caps. Given cancellation during a response, then suppress late delivery and preserve receipt cost.

## Review amendments and finite confirmation

Q-S5B-1/S5B-T-02: adopt `01_requirements.md` V1–V13 for all four runtimes and both explicit/default selection. Missing policy/account, revision mismatch and exhausted allowances omit capability only at ordinary optional admission; stale already-bound capability refuses dispatch. No-web historical snapshots never gain web. Missing/stale personal readiness remains a runtime refusal. Root excludes a new requiresWeb API/metadata/UI from S5b. Required-web harness contracts remain unsupported as a separate future feature; never infer them from free text. Requirements name actual strict import validators (unknown field rejects) versus task/recipe/source parsers (unknown field strips); preserve those semantics without claiming accepted mandatory metadata.

C-RISK-1/S5B-T-03: adopt A1–A4d in requirements with actual admission/route/manager/reserve variants, directed transplant negatives and executed PostgreSQL receipt/spend/dispatch oracles. Each native effective layered guard runs after controlled endpoint/allowlist injection and before FM delivery. Reverting the guard must make a negative test fail; syntactic parser-only tests are insufficient.

C-RISK-3: native JSON-RPC ID and relay UUID are different namespaces. Same native-ID protocol reexecution is tested separately from concurrent duplicate relay-UUID reservation; unknown/failed results never refund. Current server `ask()` creates UUID per callback, so native retries can spend again without violating durable dedup. No transport redesign is part of this decision.

S5B-T-01/C-RISK-2: adopt N1–N3 and local/native evidence boundaries in requirements. A controlled invalid public HTTPS port exercises host error before reservation inside each positive task, followed by one search/one valid fetch. Observe initialization/list/call/result and truthful IDs, cited download, terminal state and cleanup404. Generic server/client tests do not certify native fallback/replay. Six app tasks, ≤3 required personal checks and ≤3 new search/3 URL units remain the ceiling, with retained baseline/history and no replacement attempts.

Q-S5B-2: replace the existing task-create Claude-only available copy with neutral wording; assert actual selected/default availability and unavailable reason without adding UI controls.


## 2026-10-17 ADR-001 acceptance amendment — valid research separate from intentional error

The earlier S5B-T-01 sentence requiring a controlled invalid-port fetch followed by paid search/fetch **inside every positive task**, its N1-before-N2 order, and its six-task/three-check QA ceiling are superseded by this dated observation-driven acceptance method. N1 live cancellation criteria remain unchanged; only the sequence changes while the account has allowance. The Codex native client emitted an invalid-port tool call but received `approval_policy_never` refusal before any proven host result; the task had zero provider receipts and ended before paid calls. For an ordinary user's research task, the deliberate input error is an artificial dependency on model error recovery. Keep the product's strict host validation, ledger and relay unchanged. See the [dated event correction](../CODEX-ERROR-PATH-EVIDENCE-CORRECTION-REVIEW.md).

Accept three new valid-only native research tasks (one per runtime), each with its own exact two-tool handshake, managed search+valid fetch, model-authored cited report, authenticated UI download, terminal success and sandbox404. Retain actual Codex **native approval refusal with zero ledger delta**, Hermes keyless fake-host error and local host-validation matrix as separately labeled scopes; **live Codex/OpenCode host `invalid_arguments` and per-model error recovery are unproved**. That narrower error-evidence boundary is the accepted downside for this pilot and must be reconsidered if live all-runtime host rejection or error recovery becomes a release requirement.

The server-owned handshake audit may be copied by the operator through the same task's reviewed owned guest handle while execution is live; verify original/copy/browser bytes. Its provenance is operator copy, never model-authored report. The separate cited research report still must be model-authored from actual returned provider results. Cumulative retained-QA ceiling is now10 user attempts/4 personal checks/0 preparations with the original +3search/+3URL allowance; every previous failure remains in history. The independent RETAINED-QA-VALID-WEB-PLAN-REVIEW.md in the root evidence tree records the observed trigger and limits.


## 2026-10-17 ADR repair — exact Codex MCP tool approval under headless global never

Actual QA reached the Codex two-tool catalog but its valid search/fetch calls were rejected by Codex approval policy before relay dispatch. Choose documented per-tool `approval_mode = "approve"` solely for `mcp_servers.manus_web.tools.search` and `.fetch_content`, conditional on exact pinned0.162.1 effective-policy source/native qualification. Keep global `approval_policy=never`; do not approve the server by default, widen its enabled_tools, change native web flags, trust user profiles or bypass enterprise restrictions. The existing exact post-injection profile guard must require the two values and reject missing/widened/foreign entries. Version only the Codex web config digest to reject stale authority, leaving other runtime digests stable.

Accepted downside: the two intentionally selected managed tools can invoke host provider operations automatically within the user's captured task and the operator's retained account caps, without a per-call person in the headless loop. Host ownership, strict public-URL filtering, quotas and immutable receipts are the actual spend/security boundary. Reconsider the choice if pinned Codex cannot support this narrow override or an enterprise policy forbids it; never weaken those external constraints silently. The previous accepted implementation is a source baseline, not a passing native web result.

## 2026-10-17 ADR acceptance observation — N1 heartbeat witness

Actual Codex native managed search+fetch subsequently succeeded on the exact patched candidate, but the next cancellation observer's cross-channel `/proc` name/start-tick comparison failed after a readable foreground marker. We therefore use a bounded, changing private heartbeat written by the fixed **foreground native command** in the same task and read twice through the owned E2B handle while the app task is executing. Stable token/writer plus increasing sequence and guest monotonic time witness live writer progress; actual UI Interrupt, stable interrupted state, revoked relay and sandbox GET404 remain separate required effects. We accept that a trusted same-UID guest can spoof this diagnostic and that it does not identify an OS process across namespaces. Reconsider if an untrusted guest or stronger process identity becomes an acceptance requirement. No product code, provider budget or operational security policy changes; see the dated N1 requirement and independent heartbeat plan. Old failed observer receipts stay failed. Remaining five-task sequence and 2/2 provider allowance supersede the historical counters above.

## 2026-10-17 ADR acceptance observation — diagnostic-only provenance difference

OpenCode N2 passed. A later Codex N1 native command carried the requested writer with one altered character only in a RuntimeError diagnostic literal. The exact byte token gate rejected provenance before any heartbeat read; the task completed before UI interruption. The accepted operational choice is a **narrow structural source comparison** that tolerates only that reviewed diagnostic-string position, while rejecting any change to executable statements, imports, predicates, path/token derivation, timing, marker fields or other literals. It must preserve native pipeline/token/path evidence and report the native byte difference honestly. No generalized string stripping or model-ready-text inference. The heartbeat's two advancing samples and the UI/terminal/revocation/404 criteria do not change. Accepted downside: this oracle proves source behavior equivalence under a trusted guest, not exact native source bytes or resistance to same-UID spoofing. Reconsider if byte-identity itself becomes a release requirement. Current16tasks/5checks/6receipts/spend3/3; four remaining tasks/one provider pair and cumulative user13 supersede earlier ceilings. No product code or provider cap changes.

## 2026-10-18 ADR repair — Hermes CLI server-key selection

Actual Codex/OpenCode/Hermes N1 passed, but Hermes N2 exposed no managed tools in its native catalog and no completed audit/callbacks. Pinned Hermes source verified by Git blob b1cbbb39f09b3f668192de17473efd18117db78a applies the CLI `--toolsets` filter to **configured server keys**. The product supplied registered toolset name `mcp-manus_web` while its configured key is `manus_web`. Choose the bare key only for web-enabled Hermes CLI selection; preserve the registered native toolset/tool names, exact profile guard, offline behavior, host key isolation and all other runtime digests. Version Hermes web authority to reject old captured snapshots. Accepted downside: the historical non-JSON stdout bytes were not retained, so the selector mismatch explains exclusion but does not prove the exact `AGENT_EVENT_INVALID` line; do not globally silence parser errors. Require pinned filter red/green, full-CLI structured-stdout and actual MCP callback test before live Hermes N2. Reconsider if the pinned CLI's discovery contract or template identity changes; no automatic image upgrade or provider allowance increase. A separate bounded audit observer correction may use the already agreed120s/product window without relaxing exact evidence.

## 2026-10-18 ADR amendment — composed Hermes F2 pre-admission prerequisite

Adopt the [independently reviewed cross-run selector composite](../HERMES-COMPOSITE-VERIFIER-REVIEW.md) plus [offline/source wrapper bridge](../HERMES-WRAPPER-BRIDGE-INDEPENDENT-REVIEW.md) as the narrowly named **F2 pre-admission composed prerequisite**, per the [adoption decision](../HERMES-PREPAID-F2-CONTRACT-ADOPTION-DECISION.md). The accepted downside is that old-selector RED and bare-key GREEN were observed in different owned keyless sandboxes. Exact receipt/package/source/image/SDK identities and differential main-turn/title fixture invariance compensate for that limited selector comparison; they do not prove a paired same-sandbox run or production launcher execution. Preserve both historical overall FAILs and `sameSandbox=false`, `sameSandboxPairedPass=false`, `productLauncherExecuted=false`.

The bridge verifies wrapper source, product argv, profile/env/PATH/stdout and refusal behavior offline. Its local signal test observed child TERM but exit/process-group semantics remain **INCONCLUSIVE**. Defer actual guest product-wrapper execution to a reviewed, task-owned witness inside the one remaining Hermes N2; absent or failed witness prevents full product acceptance without refund or replacement. Reconsider this composition on pinned runtime, profile, source, image, asset, SDK or credential-route drift. This ADR amendment grants no startup, paid-task, full F2, fleet or release GO.

## 2026-10-18 ADR evidence correction — Codex native approval refusal

The [independent retained-event review](../CODEX-ERROR-PATH-EVIDENCE-CORRECTION-REVIEW.md) supersedes the prior Codex host-invalid-port interpretation: the emitted native result was approval-policy-never refusal, with zero task-owned provider receipts/spend. Host URL validation was not observed. Accept the narrower pilot evidence boundary: local host validation and Hermes keyless fake-host error, while live Codex/OpenCode host `invalid_arguments` and error recovery remain unproved. Keep immutable historical receipts, successful valid-only N2 and security rules unchanged. Reconsider if live host-error behavior becomes a release criterion; no paid retry follows from this correction.
