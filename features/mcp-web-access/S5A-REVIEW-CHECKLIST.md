# S5a returned-diff review checklist

Docs-only checklist for independent review of the eventual Autopilot return. Sources: [concrete brief](S5A-AUTOPILOT-BRIEF.md), [implementation plan](06_implementation_plan.md), [operational policy](OPERATIONAL-POLICY.md). Their Claude-only scope and selected limits are unchanged. No source/gate/provider execution or frozen S4 documentation/hash change accompanies this checklist. A checkbox is a review obligation, not a test result.

## 1. Trace real task authority first

- [ ] Trace authenticated task admission → captured strict versioned binding → repository/executeTask → host closure → provider call. Runtime/task/owner/account/generation/deadline come from the owned stored task, never guest arguments or nonce alone. No network while admission's owner transaction is held.
- [ ] Forged guest owner/task/account/baseURL/policy fields, stale relay generation, wrong handle, terminal task and unsupported binding digest produce zero upstream calls. A copied valid nonce from another task must not transfer authority.
- [ ] Personal probes, syntax/preparation checks, Codex and historical/offline tasks receive no web capability or provider spend. Binding changes do not silently alter personal FM readiness or rewrite old snapshots.
- [ ] Missing/disabled/exhausted capability is visibly unavailable. A captured web-enabled task whose relay cannot start reports that failure; no fabricated ready state, runtime switch or native WebSearch/WebFetch fallback.

## 2. Real PostgreSQL reservations and cancellation races

- [ ] Verify account-row lock, active task/generation recheck, duplicate handling, SUM and receipt insert form one transaction before upstream dispatch. Follow lock ordering with existing task cancellation; no new reverse ordering/deadlock.
- [ ] Race requests from same and different owners with one unit left. Task20 searches/30 URL units and shared100/100 cannot overspend. A deduplicated three-URL batch reserves its actual URL count atomically; insufficient remainder causes no upstream dispatch.
- [ ] Same task/generation/requestId + canonical arguments never redispatches, including concurrent duplicate, in-progress and unknown outcome. Changed arguments conflict. Canonical URL fragment removal/dedup precedes digest and reservation.
- [ ] Busy task/service slots, invalid input, quota exhaustion and remaining time <=1s cause zero new reservations/dispatch. Prove max2/task and max4/service with immediate busy refusal, not an unbounded waiting queue.
- [ ] Cancel before reservation; cancel after committed reservation but before send; cancel during body read; late provider completion after terminal task. Abort/revoke dispatch where possible, discard stale delivery, preserve every committed reservation including pre-send cancel, failure and unknown outcome. Do not claim abort proves zero upstream billing/work.
- [ ] Key/policy/generation changes, restart and task deletion retain consumed totals and stable account identity. Startup reconciliation never replays/refunds and does not classify another still-live worker's request as abandoned. Use actual persisted rows, not mocked transaction/lock results.

## 3. Provider boundary and complete-body semantics

- [ ] Only strict `search({query})` and `fetch_content({urls})`: trimmed query1–2000 UTF-8 bytes, 1–3 URLs each<=2048 bytes, arguments<=8KiB; reject unknown/nested options. No guest endpoint/header/credential passthrough.
- [ ] Fixed official Search GET/Fetch POST, server-only key, verified TLS/approved CA, redirect refusal, zero automatic retries. Search cannot implicitly fetch. Host does not request target URLs itself; accepted provider DNS/redirect trust remains explicit.
- [ ] Real streamed reader enforces <=1MiB and the whole30s/task-remainder deadline through natural EOF. Test no Content-Length, lying length, chunked boundary+one byte, stalled body after headers, truncated JSON, timeout/abort with a parseable prefix. None may become successful partial-body parsing.
- [ ] Complete valid null/partial/per-URL-error responses remain honest.401/403/429/503/TLS/redirect errors are bounded safe categories without raw pages/headers/key. Retry hints do not trigger a second request.
- [ ] Search10/title512B/snippet2KiB; fetch64KiB per URL/192KiB aggregate; complete escaped response256KiB. Test multibyte characters, escaping expansion and excessive metadata, not only ASCII slicing. Truncation is explicit. retrievedAt is host completion, not origin freshness; ttl0 is no freshness guarantee.

## 4. Relay lifetime and SDK-retained output

- [ ] Trace the actual E2B2.46.1 background handle: start, ready, stdin writes, completion, stop and disconnect. Exactly one task-bound handle; provider work is outside stdout callbacks, queued work bounded, replies serialized.
- [ ] Enforce16KiB request frames,256KiB escaped replies and aggregate8MiB across stdout/stderr/responses during consumption. Oversized unterminated chunks, floods and malformed frames terminate capability observably, with bounded cleanup.
- [ ] Inspect the SDK's retained `_stdout/_stderr` behavior. Tests must exercise retention and stop/disconnect, not only the application's parser cap. Describe bounded in-flight chunk overshoot honestly; no undocumented SDK mutation or exact8MiB memory claim.
- [ ] Overflow/cancel/ready-timeout before asynchronous start returns: retain stop/disconnect intent and apply it to a late handle. Test late replies, early exit and disconnect during write; no reconnect/replay, orphan handle or second terminal success. Disconnect alone is not sandbox kill.

## 5. Actual MCP and packaged asset

- [ ] Verify directly pinned maintained MCP SDK and bundler/lock/license/public origins. Run built standalone asset outside repository cwd with no per-task dependency installation; Node compatibility is an actual image/preflight gate.
- [ ] Real maintained client/server initialize → tools/list → tools/call → result/error roundtrip. Exactly the two web tools; no resources/prompts/automation/account tools. Loopback binding, Host/Origin checks and bounded HTTP bodies/concurrency are exercised.
- [ ] Managed Claude argv uses supported MCP configuration and strict config, denies native WebSearch/WebFetch for the bound web task, retains ordinary shell/file tools, profile/source/recipe/PATH/deadline controls and cancellation-at-dispatch. Provider key is absent from guest config/env/files, argv and logs.

## 6. Browser and native-evidence honesty

- [ ] API-backed browser fixture creates real owned task/binding/receipts, performs protocol-real tool calls, displays correlated sources/errors, downloads a cited artifact and cancels. Inspect fixture implementation: inserting success events/citations directly is not MCP evidence.
- [ ] Runtime/capability availability is server-derived; unsupported Codex is explicit. Research/browse entrypoints reflect it without classifying free-form prompt text. Ownership negatives remain for events and artifact downloads; drafts survive failure.
- [ ] Separate three proof levels: local real MCP/fake provider; API/browser fixture/native substitute; root actual Claude native tool→host provider→cited download. Neither prerequisites nor synthetic events establish the final native boundary.

## 7. Return decision

- [ ] Bind review to exact returned commit, include untracked/new files if reviewing a snapshot, and inspect fix deltas. Reuse shared lifecycle/accounting seams; no provider/Prisma god-object in SandboxManager or duplicate runner.
- [ ] Root runs required API/DB/sandbox/web/typecheck/build/default browser, S3 preparation, S4a personal LOCAL, Codex and explicit MCP gates plus packaged-asset checks. Retain real failures/skips with explanations; no test-only retry/skip in place of a fix.
- [ ] Only after returned-code/local gates: root's authorized Claude search+fetch, actual native results, cited download, cancel/error and cleanup404. Record finite usage and remaining limitations; no all-four web, billing/no-overage, origin freshness or universal SSRF/plugin guarantee. Update S5 acceptance/docs hashes only after those outcomes, preserving earlier receipts.
