# Conditional S5a — real Claude search/fetch vertical slice

Planning refinement against actual S4b candidate `0ef2a711b42c18b940ac49ae8b4b8e6dea0e84b4` in `/tmp/cloudru-manus-s4b-final-review`, 2026-10-13. S4b selected-root correction is still in Autopilot; this candidate is NOT the final dependency. **No dispatch, K1/K2 PASS, code or capability acceptance is claimed.** Root must refresh this document against accepted S4b, finalize names/targets and obtain independent concrete review before Autopilot GPT-6 Sol coding.

Order is root-adopted: S4b → S5a Claude web → OpenCode → Hermes → S5b remaining web adapters. Parent requirements, both existing ADRs, OPERATIONAL-POLICY and S5 host-provider REST decision remain authoritative. No new architecture ADR needed.

## Actual candidate seams

API runtime-admission owns captured personal readiness/credential transaction; runtime-registry/runtime-configs contain fixed Claude/Codex metadata/config. This registry is not yet a general capability plugin interface. TaskRepository/executeTask and SandboxManager own durable task/sandbox/cleanup; per-runtime command functions live in claude-runtime-adapter/codex-runtime-adapter. Source/recipe material and asset guards must remain intact, including incoming S4b root-parity fix.

E2BSandbox.commands.run currently returns only final stdout/stderr/exitCode. Installed e2b2.46.1 supplies CommandHandle/background/stdin separately, but those primitives are not exposed by this app wrapper. Add one narrow typed background-process handle on the existing factory; do not claim an existing MCP tunnel. Actual primitive proof already exists and must not be repeated as a paid planning probe.

No product web-capability/TinyFish service exists. New host capability code belongs in the current API process; new guest MCP asset belongs in the existing sandbox package/build. Reuse task owner/terminal state, deadline/cleanup, native event handling and artifact download; do not introduce a host HTTP gateway, token issuer, reverse SSH, queue or second lifecycle.

## Complete entrypoint and lifecycle

For operator-enabled ordinary **Claude user tasks only**, after existing personal readiness authorization capture a versioned web-policy binding with task owner/runtime/policy/account identity; no provider key inside snapshots. Personal runtime checks, syntax/preparation validations and Codex tasks do not receive the capability in S5a. If unavailable, expose a truthful reason; do not claim research is web-capable or fall back to native search. Do not add another paid personal-check wizard.

Host constructs task-bound relay callbacks in executeTask from the already owned Task, not guest fields. SandboxManager starts the managed relay after trusted asset/profile/source/recipe setup and before final CLI launch. Retain existing cancellation/deadline checks before relay startup, profile write and CLI dispatch. Guest bind127.0.0.1 only; bounded ready frame yields port/nonce; host validates and writes the selected Claude managed MCP config. CLI sees exactly our search/fetch_content web tools; disable its native WebSearch/WebFetch fallback. Use actual supported pinned Claude flags/config, preserving other currently supported source/profile behavior; any incompatible native config gets a precise unavailable reason, not silent discard or universal plugin support.

Keep provider service dependencies outside packages/sandbox: manager receives narrow task-scoped request handler and lifecycle callbacks, never Prisma/credentials. Background handle exposes pid, write-input, completion and stop through existing factory transport. stdout callback incrementally parses/enqueues within bounded concurrency and returns promptly; provider work never blocks SDK callbacks. Serialize stdin response writes. Keep nonce/request ID correlation and dedup separate from task authority. Unknown delivery/disconnect revokes this generation, fails outstanding calls and never reconnects/replays automatically.

Task interrupt first revokes local relay admission/aborts requests, then follows existing agent/sandbox cleanup. Final task success also tears down the relay before releasing its handles; cleanup failure remains observed by the existing task lifecycle rather than fabricated confirmation. Late provider replies never alter terminal task status. Task startup/relay/tool deadlines all consume existing task remainder; disconnect alone is never kill. Same-task user code may call its own local MCP endpoint under the same budgets, the already accepted trust boundary.

## Two-table accounting and host adapter

Use the existing PostgreSQL only: stable operator provider-account policy row and request receipts. No separate mutable task/global counters. Receipt includes stable account/task IDs, relay generation/request ID, canonical argument digest, reserved search/fetch units, status/times and safe outcome/source metadata; unique task+generation+requestId. Indexed accounting survives task deletion without cascade and without retaining raw fetched text solely for accounting. Key or policy revision changes never reset prior consumption; same account row remains authoritative.

Under account-row lock, check actual task ownership/active binding/generation, look up duplicate receipt, SUM consumed reservations for account/task, compare configured caps and insert reservation. Same request ID+args never sends upstream twice; different args conflict. Root policy is task20search/30URLs, service pool100search/100URLs, no automatic reset/refund/retry. Concurrency2/task and4/service, no unbounded queue; reject busy before budget reservation. Initial runtime remains one API process; durable account lock preserves caps if another process accesses the same database. Do not claim an in-memory semaphore gives distributed provider concurrency.

The approved existing shared host key is configured via backend secret mechanism; no CLI discovery/spawn, guest env, logs or DTO copy. Shared external use is outside local receipts and no-overage/billing guarantee remains explicitly absent; no dedicated account prerequisite. Host fixed REST GET search and POST fetch, TLS/corporate CA, redirect:error,30s whole-body deadline within task remainder,1MiB streamed response cap and natural EOF before JSON/schema parse. Zero implicit SDK/HTTP retry. Caller abort may leave provider billing/work unknown; reservation stays consumed.

Strict guest input is exactly search{query} or fetch_content{urls1..3}; approved metadata/options are host-fixed. Reject unknown fields/nested search.fetch/baseURL/headers; fragment removal and canonical URL dedup precede fetch-unit reservation. Host validates public URL input but never requests arbitrary target itself. TinyFish target DNS/redirect behavior is the accepted provider-side limitation, not a guarantee inferred from final_url. Use the existing verified nullable REST shapes; preserve partial per-URL errors, snippet versus text, host retrievedAt versus unknown origin fetch/cache time. Apply exact OPERATIONAL-POLICY byte/count limits and explicit truncation.

A completed in-memory duplicate can return its bounded cached result during the active generation; durable receipt contains safe outcome, not a promise to reconstruct raw text after restart. Restart leaves unanswered dispatched work unknown and stops capability; it never reissues provider calls. No new result-cache service required.

## Build-shipped maintained MCP server

Use a maintained MCP server library for initialization/protocol/session/list/call/error semantics, not a handwritten full protocol. Candidate is a bundled Node asset in packages/sandbox, built once from a reviewed directly declared/pinned library and bundler into self-contained managed .mjs plus any necessary assets. Verify actual guest Node executable/version in accepted image/operator metadata before activation; do not assume the Python standard-library transport proof proves Node/MCP modules are installed. If runtime capability is absent, report the specific blocker; no opportunistic guest npm install/new image/VM as a silent fix.

Build copies that bundle deterministically with existing copy-sandbox-asset mechanism; runtime resolves it relative to module/package, not cwd. Test built-package lookup outside repository and actual maintained MCP client against the local server. Do not place provider key or account endpoints in the guest bundle. Managed config/asset versions belong in task capability identity; they do not seed FM personal readiness or rewrite source bundles.

## Conditional code areas / likely files

These names/paths are **candidates, not a completed census or final EXPECTED_CODE_TARGETS gate**. Accepted S4b refresh may require narrower factoring:

- New shared web-capability contracts; API services web-capability (authorization/dispatch), tinyfish-provider (fixed REST), web-budget (transactional receipts) and web-policy (bounded operator config). Merge tiny private helpers where justified, no god object or generic provider marketplace.
- Existing Prisma schema plus one additive migration for two records and optional typed Task web binding; existing task authorization/repository/executor and app config/wiring. Internal service call only; a small owned availability DTO can use existing runtime/status route rather than a second gateway.
- Existing e2b-factory and E2BSandbox interface: typed background handle; new focused sandbox MCP-relay helper and build-shipped guest MCP entry asset. Existing SandboxManager and Claude adapter add start/config/stop hooks while Codex remains unchanged/web-unavailable.
- Existing package manifests/lock/build-copy script plus guest bundle build entry; exact dependency version/license/hash checked before implementation gate. New files and exports need final K1; no transitive dependency assumptions or private-registry lock regression.
- Existing task/composer/settings status/event rendering only for web availability/reason and bounded sources/tool errors; no new setup page. Source/event link rendering remains safe and owner-scoped.
- Focused real DB budget tests; HTTP adapter complete-body/abort/redirect fixtures; real MCP client/server tests; SDK framing/handle teardown tests; explicit e2e Claude-web API-backed fixture and root separate paid live diagnostic. Existing S3/Claude/Codex browser and parser regressions remain mandatory.

## Concrete implementation sequence after accepted-head gate

1. Finalize task-binding/two-table schema and pure strict tool/result contracts; implement actual atomic reservations/dedup with real DB concurrency/crash cases.
2. Implement fixed endpoint adapter with fake-provider natural-EOF/partial/error/oversize/abort/timeout tests and zero retry accounting.
3. Build the guest maintained MCP asset and expose narrow SDK handle; prove real MCP initialize/list exactly2/call/error plus split/coalesced Unicode, stale IDs, flood/frame/total cap, serialized response and stop. This local stage needs no FM/TinyFish secret.
4. Wire the whole Claude ordinary-task path through actual API/DB/manager/config/native parser/artifact pipeline. Integration fixture must trigger requests through real guest MCP/client or protocol-real relay fixture, not preinsert success events/citations. Show unsupported runtime/error reason and cancel/cleanup.
5. Final local suites/build/packaging/independent returned-code review, then root authorized single bounded Claude search+fetch→actual native results→cited downloaded artifact and meaningful cancel/error boundary under existing policy. Record only this tested S5a slice; all-runtime S5b stays future.

Required negative cases include forged owner/task/account/URL/fields, unsupported method/tool, duplicate ID same/different args, fetch-unit batch/dedup, parallel account/task limits, no budget reset on key/task deletion, no unknown refund, cancellation before dispatch/after reservation, late results after terminal, missing MCP module/CLI config, native fallback absence, malformed/unterminated/oversized frames and provider bodies. Local fixtures distinguish transport completion from local abort. User research is useful only when the real model consumes both tools and creates the cited artifact, not when a hidden backend route returns200.

## Remaining gates

Accepted S4b final commit/root native profile evidence → actual-source target/name refresh → installed K1/K2 and independent concrete S5a review → exact published Autopilot brief. This refinement runs none of those final gates and neither reads a provider key nor issues a provider/VM call. Existing relay/REST prerequisite receipts remain narrow evidence. Root-owned activation and tested OpenSpec/hash recording happen only after the complete slice passes.
