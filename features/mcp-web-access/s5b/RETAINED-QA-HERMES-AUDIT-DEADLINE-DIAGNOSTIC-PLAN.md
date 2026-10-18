# Hermes N2 audit-deadline failure — independent diagnosis and next plan

2026-10-18, independent GPT-6 Astra. **PLAN-GO for offline full-CLI/config/protocol diagnosis and a narrowly scoped corporate Autopilot repair if reproduced. NO-GO for another paid/native task now, or for declaring Hermes N2 successful.** Three accepted N1 slices and existing Codex/OpenCode N2 are preserved. No new sandbox, E2B call, model/provider request, admission, startup or source change occurred. Reviewer used local receipt/code inspection and narrowly projected read-only retained-QA Prisma SELECTs; no raw prompt/command/Base64/token/key/provider payload was printed or saved.

## Observed outcome and authoritative sequence

Receipt `/tmp/manus-s5b-retained-provenance-continuation/receipt.json` stops with TaskLocalAuditCaptureDeadline. Its three cancel entries are accepted=true for Codex d9e26745…, OpenCode09844fcc… and Hermes324e0e7c…. Their two advancing heartbeat observations, timely actual UI Interrupt, stable interrupted terminal, zero managed spend and404 observations remain separate accepted N1 evidence; do not rerun them to diagnose N2.

Hermes positive task `e378c29f-6ab8-4246-912e-54efb407cebf` was admitted08:52:08.188Z and persisted08:52:08.309Z. Actual read-only task query shows status interrupted, cancelRequestedAt08:52:33.185Z, cleanupconfirmed, completedAt=null and original executionDeadlineAt08:57:08.308Z. This was the driver's cleanup interruption after an observer failure, not natural successful completion, not product deadline expiration and not a fourth accepted N1.

The receipt has30 successful private-audit discovery transports from08:52:09.179Z through08:52:32.418Z and26 successful original-byte reads from08:52:12.602Z through08:52:32.445Z. Fail-stop occurs08:52:33.148Z; cleanup interrupt is requested08:52:33.279Z. Four new SIDs are recorded absent404; owned API/UI shutdown confirmed. Final conservation PASS records20tasks/5checks/6completed receipts/spend3/3, cumulative personal4/user13/preparation0. Remaining provider allowance is1search+1URL under unchanged4/4. These facts do not qualify Hermes N2.

## Causal findings

### A. Audit poll-count cutoff fired after approximately25 seconds, not120 seconds

`/tmp/manus-s5b-retained-provenance-continuation/driver.cjs:835` loops while before min(admittedAt+120s, task deadline) **and** polls<30. It increments polls once per executing-task discovery and sleeps700ms on absent/pending evidence. Thirty quick successful observations exhaust this count in about24seconds. Error TaskLocalAuditCaptureDeadline conflates count exhaustion with time exhaustion; actual task still had approximately275seconds to its product deadline.

Successful original-byte reads followed by continued polling imply the parsed envelope was `state: pending`: invalid JSON/shape, unusable state or failed transport would produce different errors; complete state would reach validation/postseal read. No postseal read or recorded taskLocalAudit success exists. Thus file presence and reader transport worked; a complete first-handshake audit was not observed. This cannot distinguish zero initialize from initialize-without-list, because pending envelope intentionally publishes no partial records. Sandbox was later deleted, so the lost guest file cannot be reconstructed from receipt.

This is an operational observation-limit issue, but it is **not sufficient explanation for safe paid retry**, because B/C below expose a separate full-CLI problem.

### B. Actual Hermes model-visible discovery had no managed MCP tools

Read-only taskEvent projection contains exactly three stored events:

| Time after task creation | Event | Safe observed fact |
| --- | --- | --- |
| 9.891s | error | code AGENT_EVENT_INVALID; exact static message `Invalid Hermes native record` |
| 18.791s | tool_call | native `tool_search`; input mentions manus_web (payload not emitted) |
| 18.803s | tool_result | `tool_search`, toolError=false; structured result total_available=1, two result names terminal/terminal, empty tools map; mentions search/fetch/manus names but does not return managed tools |

There are zero search/fetch native calls and zero task provider receipts. The model did attempt tool discovery; evidence does not support blaming it for ignoring available registered MCP tools or a TinyFish failure. It proves managed tools were absent from that observed tool-search catalog at that moment. It does not alone prove they could never register later.

### C. Invalid native stdout has already poisoned successful terminal acceptance

Current product [Hermes parser](/tmp/cloudru-manus-s5b-approval-review/packages/sandbox/src/hermes-event-parser.ts:12) emits the exact error above only when a nonempty native stdout line cannot be parsed as JSON, sets HermesStreamState.terminal=failed, and rejects a later result if a terminal state already exists. [SandboxManager](/tmp/cloudru-manus-s5b-approval-review/packages/sandbox/src/sandbox-manager.ts:249) also latches agentError=true; its final checks reject Agent reported an error even if native exit/result would otherwise succeed. The same static parser error appeared in accepted Hermes cancellation at13.945s, before its terminal tool call55.732s. N1 interruption criteria are independent of successful terminal output, so that does not revoke N1; it makes a simple longer N2 wait insufficient.

Exact offending stdout bytes were discarded by this parser and are not in the normalized error event. There is no basis here to call them harmless logging, malformed JSON due to a particular warning or a specific model error. Do not silence all non-JSON stdout or reset agentError merely to obtain a green task.

## Product seam to reproduce, with evidence limits

Product [hermes-runtime-adapter.ts:32](/tmp/cloudru-manus-s5b-approval-review/packages/sandbox/src/hermes-runtime-adapter.ts:32) launches the real `hermes chat ... --format stream-json --toolsets terminal,file,skills,mcp-manus_web`. The managed config key is `mcp_servers.manus_web`. Reviewed launcher bytes at `/tmp/manus-s5b-build-ops-attempt2/context/patch/run-agent.py` hash e86cdb82058c69052589f39473de05af06b0e853cf3c6cedb1880d6c4206babb and configurator c5df83e768f5e22b3685f8ceeef13af649ea05ff88fda5f8abf92ead7310640c match accepted asset lineage. Launcher validates existing profile, loads HERMES_HOME runtime-env and forwards CLI arguments; it does not explicitly register MCP or remove the requested toolset. Configurator is used only when profile absent; normal prepared managed profile is preserved.

Cached upstream source supplies a concrete candidate mechanism:

- `/tmp/s4d-hermes_cli_main.py:2956` sets MCP server filter from args.toolsets before discovery; comment says configured server **keys** determine spawned servers.
- `/tmp/s4d-hermes_cli_cli_init_mixin.py:218–234` exempts bare configured MCP server keys from early unknown-toolset validation, while a `mcp-` prefixed registry toolset may not exist until discovery.
- `/tmp/s4d-model_tools.py:150` deliberately does not discover MCP on import; each entry point owns discovery. Registry-only toolset selection therefore depends on successful CLI startup discovery.

The product supplies `mcp-manus_web` while configured key is `manus_web`. A CLI filter/name-resolution mismatch could explain no handshake, terminal-only catalog and an early unknown-toolset warning on stdout. **This is a source-grounded hypothesis, not an established exact root cause:** the local cache does not contain `hermes_cli/mcp_startup.py`'s actual prefix/alias handling, and normalized events do not retain the offending stdout line. Confirm pinned source/version/hash before assuming bare-key replacement is correct. Cached files alone are not fresh guest rootfs attestation.

Earlier keylessv6 [probe](/tmp/s5b-hermes-native-mcp-v6-probe.mjs:97) calls `register_mcp_servers` directly, queries registry `mcp-manus_web`, then invokes handlers. It proves installed client/transport/registration works under explicit registration, but bypasses full `hermes chat` CLI filter/config/loading/startup warnings/model-visible tool catalog. Repeating that direct-register probe would not resolve this gap.

## Narrow offline-first repair brief (corporate Autopilot GPT-6 Sol)

1. **Reproduce the full boundary without paid resources.** Use exact pinned Hermes source/CLI identity, obtain/verify the immutable mcp_startup/filter implementation and relevant config/toolset startup code. Trace generated managed profile→HERMES_HOME→launcher→actual CLI argv→filter→registry→tool definitions supplied to the model. Exercise actual CLI startup against maintained local owned MCP server and deterministic fake model/provider transport; no generic SDK/direct register replacement. Capture only sanitized stdout classification/allowlisted static warning and catalog/tool names, never credentials or raw user prompt. If exact pinned CLI cannot be executed locally, report that blocker and design a separately reviewed bounded **keyless** qualification; do not spend an app admission to discover whether the configuration works.
2. **Causal positive/negative controls.** Old full-CLI invocation reproduces missing managed catalog or offending output; corrected narrow invocation gets actual initialize+exact search/fetch list and both real native callbacks against fake host, without parser-poisoning stdout. Reject foreign MCP/server/default/project overrides and native web enablement; retain exact two-tool allowlist, host-only provider key and source/PATH/offline/validation behavior. Record warnings on the proper channel; do not blanket-ignore malformed stdout.
3. **Minimal product scope only after cause proof.** Primary targets: packages/sandbox/src/hermes-runtime-adapter.ts, hermes-profile-guard.ts and their existing tests; managed-web-profile.ts only if config/alias mapping is proven wrong. Add a pinned full-CLI seam test and manager/event-parser regressions in existing Hermes test suites. Change hermes-event-parser.ts only if pinned legitimate protocol framing requires a precise, bounded normalization with negative controls; otherwise fix invocation/startup emission. Existing e2b-template launcher/configurator/image packaging changes require demonstrated need and separate asset/readiness review, not an automatic image upgrade. If native web semantics change, version Hermes-only webMcpConfigDigest and test stale/new authority through admission/manager/real DB; preserve Claude/Codex/OpenCode digests. Root reviews returned exact source and reruns canonical local/QE gates. No local substitute coder.
4. **Separate operational observer correction.** Keep the original120s audit acquisition/product deadline and all exact audit/copy/source invariants. Make polling cadence/count represent that bounded observation window (e.g. a reviewed scheduled cadence within30 polls), and record sanitized last-state/poll count/elapsed/error class so poll exhaustion is not mislabeled elapsed deadline. No unconditional timeout increase or reuse of another task's audit. Offline replay of synthetic pending→complete and pending-only sequences must demonstrate correct cutoff; current actual pending receipt is retained as failure, not converted to success.

**PLAN-GO** covers that diagnosis/reproduction/repair preparation. **NO-GO** on another live attempt until full-CLI registration and structured-stdout controls are established, patch/source/local review closes, and the new operational package is independently reviewed. No new product defect is claimed solely from an unverified upstream comment; the observed catalog absence and irreversible parser error are concrete integration failures requiring this investigation.

## Conditional one-task continuation, not authorized/executed here

Only after the above controls close, one newly reviewed Hermes-only valid N2 attempt is justified to obtain the remaining actual native/provider/artifact evidence. Preserve all accepted3N1 and Codex/OpenCode N2; do not repeat them. Fresh baseline must still be20tasks/5checks/6completed receipts/spend3/3, existing personal4/user13/preparation0, unchanged settings/history/main and all prior cleanup/group identities settled. One user task means cumulative14 and full success21tasks/5checks/8receipts/spend4/4 with exactly the remaining1search+1URL. Zero receipts on the failed attempt do not refund its app admission.

That ceiling must be a separately reviewed cumulative amendment/package under root's existing autonomous scope; no quota/account reset, replacement loop or new personal check is implied. If an actual image/identity change makes readiness stale, stop and revisit the bounded plan rather than seeding success or silently adding a check. New task uses valid-only research, own audit and original/copy/browser equality, model-authored returned-source report, UI download, genuine terminal success and404. Any error, extra callback, unknown POST/cleanup or missing evidence stops without automatic retry.

No source or operator driver was changed in this review. Actual accepted slices remain retained; Hermes N2 and complete S5b acceptance remain open.

## Subsequent pinned-source clarification, 2026-10-18

Independent reread of newly supplied official commit818c13be1dc4fd28987e1e881a9408224afd4535 mcp_startup.py verified14329bytes/Git blobb1cbbb39f09b3f668192de17473efd18117db78a. Literal configured-key filtering is now established: product passes registered toolset mcp-manus_web instead of configured server key manus_web. See HERMES-MCP-CLI-FILTER-AUTOPILOT-BRIEF.md for the minimal exact-key/Hermes-digest fix, causal pinned/full-CLI tests and independent gates. The historical non-JSON stdout line remains unidentified; no blanket parser tolerance or paid retry is justified. Full keyless CLI reproduction can be a deliverable inside the newly authorized coding task, not a separate prerequisite to starting the source fix; it remains required before native paid continuation.
