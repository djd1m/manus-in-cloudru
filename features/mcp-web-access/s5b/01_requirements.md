# S5b proposed requirements

PLANNED; these identifiers are proposal-local, not current OpenSpec acceptance evidence.

## Stakeholders and outcome

Users select Codex, OpenCode or Hermes and obtain the existing managed two-tool TinyFish capability, with genuine results rendered and cited in downloadable artifacts. Root operates/accepts exact-source releases; corporate Autopilot implements; independent Astra reviews. Existing Claude, offline/native behavior, selected source/recipe instructions and compact A UI remain supported.

## Functional requirements

| ID | Priority | Given / When / Then acceptance scenario |
| --- | --- | --- |
| S5B-FR-1 | MUST | Given qualified asset, current personal readiness and enabled account policy, when a user task chooses each runtime/default, then snapshot, API availability and actual launch agree on managed web; historical no-web snapshots still read. |
| S5B-FR-2 | MUST | Given a bound task, when native MCP initializes and lists tools, then exactly `search` and `fetch_content` are exposed through the owned loopback endpoint and existing relay; actual native call/result/error maps to existing UI events without fabricated IDs. |
| S5B-FR-3 | MUST | Given arbitrary recipe/project/profile MCP or changed managed config, when preparation or final launch guard runs, then reject before FM credential dispatch; managed owned entry alone is accepted, native web/search remains disabled. |
| S5B-FR-4 | MUST | Given runtime-validation or internal personal check, when admitted/launched, then no web binding, relay or provider reservation exists. |
| S5B-FR-5 | MUST | Given simultaneous runtimes sharing an account, when requests reserve/replay/conflict/cancel/restart, then existing atomic limits, immutable receipt history, no refunds and duplicate-ID no-redispatch hold. |
| S5B-FR-6 | MUST | Given cancel, deadline, relay loss or late SDK handle, when cleanup runs, then capability revokes, late result cannot revive task and every created sandbox is terminated; native acceptance requires direct 404. |
| S5B-FR-7 | MUST | Given missing/unqualified Hermes MCP client, when availability/launch is evaluated, then managed web is unavailable with an actionable package/asset reason while ordinary offline Hermes remains available. Given qualified locked image, then native managed MCP works with exact toolset allowlist. |
| S5B-FR-8 | MUST | Given selected source/recipe instructions and native results, when task finishes, then original instruction bytes/ordinary init/PATH contracts hold and downloaded artifact cites returned source URLs; Hermes receives guidance through its managed prompt seam. |

## Non-functional requirements

| ID | Constraint and observable pass criterion |
| --- | --- |
| S5B-NFR-1 | Provider key stays on host; no key in guest config/env/events/artifacts. Existing user ownership/encrypted FM credentials remain intact. Negative filesystem and serialization tests precede live acceptance. |
| S5B-NFR-2 | Preserve whole-attempt ≤30s/task remainder, zero automatic host HTTP retries, global4/task2 concurrency, bounded frames/output and 8MiB consumed traffic. Native reconnect may submit another accounted request; no universal exactly-once/RSS/remote billing abort claim. |
| S5B-NFR-3 | Runtime/config identity binds actual capability; changed asset/config naturally invalidates affected readiness. No seeded checks or transplanted authority. All three new runtimes required for completion, plus Claude regression. |
| S5B-NFR-4 | Existing real PostgreSQL reservation tests, actual maintained-server protocol tests, manager/guard tests and API-backed browser flows pass on exact returned source. Mock tests cannot establish native E2B acceptance. |

## Constraints and scope boundaries

No payments, new VM, public gateway/ports, provider-selection UI, per-task package installation or hidden PYTHONPATH. Preserve Next.js/Fastify/Prisma/ManusRU/Copilot style. TinyFish is default; FM web-search support is settled absent. Reuse current two tool schemas and provider endpoints; no generic crawler or provider hosted-MCP. Existing provider-side DNS/redirect and trusted E2B SDK-buffer limitations remain explicit. Product code/packaging belongs exclusively to Autopilot.

Proposed native QA ceiling, finalized by root from persisted baseline: six user task admissions (cancel then positive for each runtime), at most three necessary personal checks, ≤3 additional search and ≤3 fetched-URL units on the retained S5a QA account. Failures/unknowns consume allowance. Main account 100/100 and all historical receipts stay intact; no reset/new account to erase spend. No spending by planning/review.

## Open operational facts

Root must freshly qualify Hermes interpreter MCP and actual native handshake, refresh observed locked-template identity if needed, confirm persisted QA usage and exact later dispatch seed. These facts are acceptance prerequisites, not permission questions. Planner has not run those operations.

## Settled admission matrix (Q-S5B-1, S5B-T-02)

This matrix specifies future behavior, not executed tests. R = Claude/Codex/OpenCode/qualified Hermes; S = explicit selection/default inheritance. Run each row for every R × S (8 variants), except Hermes-only rows (2). Readiness is independent of web availability. “Offline” means normal native task with original restrictions and zero web binding, relay, receipt or provider call; FM use remains allowed for a valid ordinary task.

| Row | State at admission | Availability / snapshot / actual launch oracle |
| --- | --- | --- |
| V1 | Enabled/current account, both allowances positive, readiness current | Available; runtime-specific web binding; owned relay; native launch |
| V2 | Independently cover (a) operator web policy disabled with account enabled and (b) operator policy enabled with provider account row disabled | Unavailable reason; ordinary task remains offline, captures no web binding, starts no relay and makes no reservation/provider dispatch; API/integration confirms both independent controls for each runtime and explicit/default selection |
| V3 | Configured provider account absent | Unavailable reason; offline |
| V4 | Configured/account policy revision mismatch | Unavailable reason; offline |
| V5 | Search allowance exhausted, fetch positive | Whole two-tool capability unavailable; offline |
| V6 | Fetch allowance exhausted, search positive | Whole two-tool capability unavailable; offline |
| V7 | Both allowances exhausted | Unavailable reason; offline |
| V8 | Personal readiness missing | Runtime unavailable; no task launch, binding, relay or receipt |
| V9 | Personal readiness stale after asset/credential/source identity change | Existing stale-selection refusal; no launch; real recheck required |
| V10 | Historical no-web snapshot, otherwise valid original authority | Historical read succeeds; never enrich with web; execute only under applicable existing launch rules |
| V11 | Hermes client missing/unqualified, ordinary task and current offline readiness | Web unavailable with package/asset reason; offline |
| V12 | Policy becomes unavailable after UI availability but before capture | Re-evaluate V2–V7 at admission; ordinary task captures no web and UI reflects actual state |
| V13 | Captured web becomes stale/revoked before dispatch or reserve | Refuse bound capability before FM/provider dispatch at applicable seam; never silently drop binding and continue offline |

Root scope decision: S5b adds no mandatory-web metadata/API/UI. No supported `requiresWeb`/`requiredWeb` contract exists; a future typed required-web feature needs its own design and acceptance. Ordinary tasks remain optional-web; natural-language source/recipe/task text is never scanned to infer a hidden admission toggle. Already-bound stale capability still refuses under V13. Therefore there is no supported mandatory-web launch to silently downgrade, and no claim that supplying an unknown field establishes such a contract.

Actual validator behavior is narrower than universal unknown-field refusal:

| Existing validator / caller | Observed source behavior for extra `requiresWeb` metadata | Planned bounded confirmation, no new contract |
| --- | --- | --- |
| `apps/api/src/routes/harness-import.ts:14` JSON preview `body` union and `:15` confirmBody | Both `.strict()`; unknown top-level field rejects with existing400 VALIDATION_ERROR before import/confirm service | Extend `apps/api/src/__tests__/harness-http-db.test.ts`: valid preview/confirm controls, then unknown field →400/no service mutation; no provider/model call |
| `apps/api/src/schemas.ts:8` CreateTaskBodySchema and `packages/shared/src/harness-contracts.ts:65` ExecutionSelectionSchema, consumed by `routes/tasks.ts:80` | Both object sides use default Zod stripping; otherwise valid task may be accepted, extra metadata absent from parsed body/selection | Extend `apps/api/src/__tests__/harness-route-validation.test.ts`: unknown field is stripped, does not enter admission/snapshot or change optional V2 behavior; do not assert400 |
| `packages/shared/src/harness-preparation-contracts.ts:4` HarnessRecipeSchema, parsed at `routes/harness-library.ts:41` and `services/harness-library.ts:137` | Default object stripping; otherwise valid recipe remains valid and extra field has no semantic effect | Extend `apps/api/src/__tests__/harness-library.test.ts`: extra field absent from parsed/stored recipe; original steps preserved |
| `packages/shared/src/harness-source-contracts.ts:4` HarnessSourceManifestSchema; harness-library create/edit bodies at `routes/harness-library.ts:7` | Default stripping; not a machine-readable required-web contract | Existing source/library test extensions confirm no accepted web requirement in parsed representation; source instruction bytes remain intact |

These are source-inspected semantics and future confirmation obligations, not executed tests. Preserve existing strict refusal where present; do not broaden S5b into a global strictness change or pretend stripping is rejection. Multipart metadata is not covered by the strict JSON preview claim. Unknown metadata discarded by a non-strict validator carries no capability or promise, even if the ordinary task/recipe itself is accepted. Availability UI continues to report actual optional web state.

API-backed browser coverage is bounded: V1 for each of three added runtimes under explicit and default selection (6 cases); V2 ordinary offline once per added runtime (3); V8 missing and V9 stale readiness once each; V11 Hermes once; V12 race and V13 stale captured authority once each. API/integration matrix covers remaining combinations without new live admissions. Verify settings/task-create reason agreement, draft preserved on refusal/reload, original source/recipe selection, keyboard reachable controls and no seeded readiness success. Existing available text in `task-create-dialog.tsx` must become neutral “доступен” (Q-S5B-2), with component cases for all three/default and visible unavailable reason; no layout change.

## Native evidence and bounded faults (S5B-T-01, C-RISK-2)

Each row runs once for each exact Codex/OpenCode/Hermes executable. Native success is not inferred from a generic SDK, import or cached catalog.

| Case | Actual native evidence required | Ceiling / terminal oracle |
| --- | --- | --- |
| N1 cancel, before N2 | Start web-bound app task; observe native execution and a real guest-created marker that waits without web calls; cancel only after marker observation while executing | 3 tasks total, intended zero provider units; cancellation terminal, no late completion, direct sandbox GET404 |
| N2 success plus controlled host error | Observe initialize and live tools/list exactly two; native fetch of `https://example.org:444/` returns host `invalid_arguments`, then exactly one search and one valid public-URL fetch; native receives results and creates cited artifact | 3 tasks total, at most3 search +3 fetched-URL units aggregate; browser downloads actual artifact and opens returned source; terminal success and direct404 |
| N3 ID accounting | Within N1/N2 preserve emitted native names/IDs and raw-to-normalized events; count call/result pairs only on actual native IDs, report absent IDs as unpaired | No extra tasks/units; Hermes absent IDs remain absent; timing/receipt UUIDs never synthesize pairing |

Source check: `canonicalWebInput` in `apps/api/src/services/tinyfish-provider.ts` rejects nonempty URL port; `createTaskWebCapability.call` canonicalizes before `reserveWebRequest`. Port444 therefore yields host validation error with zero receipt/provider dispatch; this is not a private-IP or network probe. Autopilot must first causally test that same order with the maintained server. If a native client declines the invalid URL without invoking the host, N2 has not proved native host error; report the missing observation and stop, without replacement paid tasks. A proven keyless native diagnostic route against fake-host maintained server may fill that gap only after root bounds/authorizes that separate operation; no such command is currently asserted.

Each admitted app task uses existing captured absolute task deadline (record actual value), plus acceptance observer ceiling 600s from admission: cancel/cleanup at the earlier deadline; do not increase product deadline or restart the clock. N1 marker must arrive within120s or cancel and mark the attempt failed. Cancellation while native process is still waiting is required; cancellation after completion does not count. Provider attempt stays ≤30s/task remainder. Missing initialize/list observation is an evidence gap, not permission to infer it from a finished artifact.

Local maintained-server/manager tests cover relay loss, deadline, late handle, oversized/progress floods and revocation for each runtime. Controlled HTTP tests can send session404/repeated native JSON-RPC IDs and exercise server errors; they do not prove Codex retry or OpenCode fallback occurred. Exact-native 404/reinitialize/replay and HTTP→SSE fallback/progress are conditional qualification observations only where source-proven invocation is feasible within the above tasks or separately bounded keyless operation. Record “not induced/not proven” otherwise; host deadlines/ledger safety must still pass local tests. No fabricated native tool-invoke command or generic-SDK substitution.

Read retained `s5a-qa-tinyfish-20261015` receipts first. Increase only by ≤3 search +3 URL units; 4/4 is valid only if actual baseline is1/1. Six app admissions includes early failures; ≤3 real personal checks only if identities require them; no extra preparation admission. Unknown/failed/native retry calls consume available increments with no reset/refund/replacement. Per-task hard caps remain20 search/30 fetched URLs, with no QA knobs. Earlier Hermes/S5a/keyless history stays separately retained. All three successes plus Claude regression are required; this proposal performs none.

## Authority and ledger matrix (C-RISK-1/3, S5B-T-03)

Planned locations are existing tests, expanded by Autopilot; test titles below are obligations, not implemented claims. All R variants include real current snapshot V4/V5/V6/V7 and actual admission→route host creation→manager extraction→reserve path. For each denial assert zero provider transport calls and unchanged receipt count/account spend; prelaunch denials additionally require zero FM-bearing native dispatch. Use distinct FM/provider sentinel secrets.

| Acid / planned title | Finite stimuli and required oracle | Existing location |
| --- | --- | --- |
| A1 `rejects web authority for non-user runtime snapshots` | Each R × runtime-validation/internal personal check; no binding/relay/receipt; inject invalid binding to prove schema and downstream refusal; valid user counterpart reaches host | `apps/api/src/__tests__/web-capability-db.test.ts`, sandbox manager tests |
| A2 `rejects changed managed configuration before FM delivery` | Each new runtime × unmanaged supported layer, changed owned endpoint, widened allowlist, enabled native web/search; secretless preparation and post-injection effective guard; exact valid entry positive control | `packages/sandbox/src/__tests__/sandbox-manager.test.ts` plus existing runtime guard/manager tests |
| A3 `enforces web authority across runtime snapshots` | Each R × wrong owner, wrong purpose, stale generation, policy revision, account identity, config digest, asset identity, cancelled/nonexecuting task, expired deadline; otherwise valid binding transplanted to each other R (12 directed pairs) rejects | `apps/api/src/__tests__/web-capability-db.test.ts` |
| A4a `shares last account unit across native runtimes` | Real PostgreSQL concurrent Codex/OpenCode/Hermes on final search unit, then final URL unit; exactly1 new receipt/transport dispatch/consumed unit per race; all losers rejected | `apps/api/src/__tests__/web-budget-db.test.ts`, `web-capability-db.test.ts` |
| A4b `deduplicates relay UUID and refuses conflicts` | Each R: concurrent same relay UUID/same args →1 receipt/dispatch; same relay UUID/changed args →conflict/zero additional spend; new UUID after cap →refusal | Same DB files |
| A4c `retains charges across generation and restart` | Each R: failed and dispatched→unknown receipts across reconciliation/restart, new generation, key rotation and task deletion; retained account/task units, no refund or replay redispatch | Same DB files |
| A4d `accounts native reexecution as fresh relay callbacks` | Maintained server repeated same native JSON-RPC ID causes callbacks with distinct relay UUIDs where callback reexecutes; bind both through real DB with allowance2→2 receipts, allowance1→second refused | Server protocol test plus both DB files |

Native JSON-RPC IDs identify client protocol requests; the current server `ask()` creates a fresh UUID on every callback. Durable dedup key is task + generation + **relay UUID**, never native ID. Reconnect/replay with the SAME native ID can reexecute callback, allocate a fresh UUID and consume another unit. No universal exactly-once promise. Same-relay-ID duplicates remain no-redispatch; failed/unknown charges remain spent.

Run DB matrix through canonical `npm run test:db`/`scripts/test-db.mjs`, with real PostgreSQL and `RUN_DB_TESTS=1`; inspect executed counts and fail acceptance if required tests skipped. Provider transport may be faked to count dispatch; reservation transaction may not. Retain Claude, ownership/encrypted credential, source/PATH and ordinary offline regressions. API-backed UI failures must expose readable actual errors, not success text; no provider secrets in guest writes/env/relay/events/artifacts.


## 2026-10-17 native acceptance amendment — split planned error from valid research

This dated amendment supersedes the proposed N2 `invalid fetch → paid search → paid fetch in the same task` sequence, the old operational N1-before-N2 ordering, and the earlier ceilings of six user admissions/three personal checks above. Those lines remain as the original plan and are not evidence that it passed. S5B-FR-1–8, security boundaries, local tests and the N1/N3 acceptance predicates remain in force; only task order changes so an ordinary valid-research task can precede its runtime’s cancellation while account allowance remains available. This amendment changes the acceptance method after the retained QA Codex task actually invoked the invalid-port MCP tool, observed its error with zero new provider receipts, then ended without continuing to paid research. It does not change product code or claim that valid research has passed.

Revised N2 requires a **new ordinary valid-research task for each of Codex, OpenCode and Hermes**. In each task, the actual native client must complete its own ordered `initialize` and live `tools/list` with exactly `search` and `fetch_content`; invoke one managed search and one valid public-HTTPS fetch; expose the actual returned results/source URL in task events and UI; create its own cited Markdown report under `/artifacts`; reach successful terminal state; and yield an authenticated browser download of that report plus direct sandbox GET404. Native IDs are used only when emitted. A text claim or a different task's audit never substitutes for that task's calls. No deliberately invalid URL precedes these valid calls.

The **error path is separately scoped evidence**: actual Codex native invalid public port → host `invalid_arguments` with zero reservation/provider spend; actual Hermes keyless native client error through the maintained fake-host relay; and local maintained-server, PostgreSQL and API tests for normalization and pre-reservation rejection across runtimes. Live OpenCode native host-error rendering and model error→success recovery in each runtime remain **unproved**, and must be reported that way. These are not mandatory evidence for the three ordinary valid-research tasks under this amended pilot acceptance; revisit the boundary before claiming all-runtime error recovery.

Task-local protocol audit bytes are captured from the server-owned private guest file **while the same task is executing**. An operator may copy those exact immutable bytes into the same guest's `/artifacts/mcp-protocol-audit.json` via the reviewed owned E2B handle; require source/copy byte equality before task termination and browser-downloaded byte equality afterward. Call it operator-copied protocol evidence. The model must independently author the separate cited research report; the operator must not write that report or invoke the MCP tools for it. Same-UID tampering, complete client byte consumption and future reinitialization remain outside this first-completed-handshake witness.

Retained QA accounting is cumulative across immutable prior attempts. Observed baseline before the next admission is 11 tasks, 5 personal-check rows and 2 completed provider receipts at 1 search/1 fetched URL. The bounded continuation permits six further user tasks, for at most **10 cumulative user attempts**, **4 cumulative personal checks**, zero preparations, and only **3 additional search + 3 fetched-URL units** under the same account/revision/caps4/4; failed/unknown units stay consumed. Full success would leave 17 tasks, 5 checks, 8 receipts and spend4/4. These are QA ceilings, not user-facing product limits or permission to replace a failed task automatically. Preserve prior errors, cancellations, historical rows and separate main-account spend.


## 2026-10-17 native Codex MCP approval repair requirement

Actual valid-research QA on Codex produced valid native `search` and `fetch_content` tool calls but both ended with the exact native error `MCP tool call requires approval, but approval policy is never`, before any host/provider receipt. A completed task and a correct two-tool handshake do not satisfy S5B-FR-2/N2. A repaired managed profile must allow only these two **owned** MCP tools to execute without a human prompt in the existing headless run, while global `approval_policy=never`, disabled native web, owned endpoint, exact tool allowlist, host key isolation, URL validation and ledger remain intact. A third/unmanaged server or altered approval/endpoint/tool config must fail before FM credential dispatch.

Bind the Codex-only managed-web approval contract to a new `webMcpConfigDigest('codex')`; old captured Codex web tasks with the previous digest must refuse instead of silently gaining approval. Claude/OpenCode/Hermes digests remain unchanged. Parser and mock tests are not native proof: a new real Codex E2B task must show both managed callbacks reaching the host/provider and the model using actual returned results. If pinned Codex0.162.1 or an external managed policy prevents the exact per-tool override, fail closed and report the gap; do not widen global approval or use an unverified local binary.

## 2026-10-17 N1 witness amendment — retained QA after Codex native positive

The earlier marker plus cross-channel `/proc/<pid>` identity oracle is superseded for N1. In a real Codex cancellation attempt the native foreground tool call was still open and its guest marker was readable, but the separate E2B SDK channel did not reproduce its `/proc` start ticks or process name. That attempt was cleaned up and retained as **failed N1 evidence**, not as a product interruption failure or a successful UI cancellation. The cause of the identity mismatch is unproved; do not infer a shared PID namespace.

For each runtime's new N1 task, the fixed native foreground command writes a private same-task JSON heartbeat through an atomic replace every100–200ms. The marker carries a fresh task/run token, version, hold kind, stable opaque writer metadata, strictly increasing integer sequence and guest monotonic time. Through the qualified owned same-sandbox handle, read the **same marker twice**,300–500ms apart, with bounded bytes and safe file/type/ownership checks. Both observations must match the exact task token and writer metadata; sequence **and** guest monotonic time must increase while task/SID/start/endAt remain unchanged and the task is executing. A static marker, incomplete write, changed writer, stale observation or absent source-grounded native command fails closed. Do not compare native and SDK PIDs or guest time to host wall time. This is a trusted-guest foreground-progress witness; it does not prove OS executable identity, client byte consumption or resistance to same-UID spoofing.

Dispatch actual UI Interrupt within2s of the **start of the second marker read**, before the earlier task/120s marker deadline; then require stable interrupted terminal state, no later completion in the observation window, relay revocation and direct owned sandbox GET404. A cleanup interrupt after an observer failure does not pass N1. Cancellation tasks must add zero unexpected web calls/receipts/spend; any callback or uncertain cleanup stops the retained run. N3 preserves actual native IDs and labels absent OpenCode started events or Hermes IDs as unpaired/unknown, never synthesizing provenance.

Observed retained baseline is now **14 historical tasks,5 personal-check rows,4 completed web receipts and spent2 search/2 fetched URLs**, cumulative personal4/user7/preparation0. Codex N2 passed with actual native search+fetch, model-authored cited report, UI download, same-task operator-copied audit byte equality, completion and GET404. Remaining reviewed ceiling is **five** user tasks in order OpenCode valid positive → Codex cancel → OpenCode cancel → Hermes cancel → Hermes valid positive; cumulative user attempts ≤12, personal4, preparation0. Exactly2 search+2 fetched-URL units remain under the existing account caps4/4. Full success would total19tasks/5checks/8receipts/spend4/4. Do not repeat Codex N2, reset/refund history or infer all-runtime acceptance from its single pass. The independent heartbeat plan and a frozen-script review are prerequisites before new admission.

## 2026-10-17 N1 provenance/accounting amendment after OpenCode native positive

OpenCode N2 subsequently passed with its own real search/fetch, cited model report, source/browser download, same-task audit equality, completion and GET404. The next Codex N1 task completed before UI interruption because the QA exact-Base64 provenance predicate refused a **one-character change inside a RuntimeError diagnostic string** in the native command. No heartbeat read was attempted; absence of a marker was **not established**. The task and its cleanup stay failed N1 evidence. This is an operational QA oracle defect, not evidence of product cancellation failure or permission to weaken the heartbeat progress/UI/cleanup criteria.

The provenance repair may accept only the reviewed diagnostic-string position when the actual decoded native command has the same complete executable source structure, predicates, imports, path/token derivation, timing, marker publication and all other literals as the pinned writer. Its Base64/pipeline/token/path must still be well formed and source-grounded. Record that native bytes differed by this narrowly allowed diagnostic text; do not call them byte-identical. Malformed/noncanonical/oversized Base64 or any other source difference fails. Test exact and observed-variant positives plus mutations of predicates, path, timing, imports, body, added statements and unrelated literals offline before live use. Never execute decoded candidate source on the host. Two advancing guest heartbeat samples, live task/SID, actual timely UI Interrupt, stable interrupted terminal, relay revocation and GET404 remain mandatory; model text never substitutes.

Actual new baseline is **16tasks/5checks/6completed receipts/spend3search+3fetched URLs**, cumulative personal4/user9/preparation0 under the same caps4/4. After an independently reviewed offline repair and separate exact-byte operations review, the bounded continuation permits **four** further user tasks: Codex N1 → OpenCode N1 → Hermes N1 → Hermes valid N2. Cumulative user ceiling becomes **13**; personal4/preparation0 remain fixed, and only **one** search+one fetched-URL unit remains. All cancellations must occur while allowance remains3/4 and add zero provider units. Full success would total20tasks/5checks/8receipts/spend4/4. Prior ceilings and attempts remain historical; this is not permission for an automatic extra attempt if a new one fails. Preserve exact old rows/charges and fail closed on unknown cleanup.
