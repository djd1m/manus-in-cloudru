# Independent native MCP operational pre-review

**CONDITIONAL — keep GO=false.** Exact script reviewed: `/tmp/s5b-hermes-native-mcp-probe.mjs`, SHA-256 `ab638f6b84bd8f3edca961ea3305a2e9615adadd582ff5223a5f5bb1104b7e6e`. Package/binding match; all six candidate/image bindings remain null. This is operational source review, not execution evidence or approval of a future image. No cloud calls, probe execution, tests, provider calls, credential reads, or product/source edits performed. Only this report was written. Used code-critic and repository AGENTS; recalled applicable project memory.

## God-object growth (BLOCKING)

None in this operational script.

## Security violations (BLOCKING / HIGH)

No concrete finding in reviewed scope. Root GO plus script hash and required future bindings fail closed before creation. Candidate relay and server asset hashes are checked before import. Old selector/release are rejected. Control URLs are restricted to loopback; TLS bypass is rejected. Sandbox creation supplies no environment credentials, denies outbound traffic and public ingress. Python records only presence booleans for seven named credential variables before/after; this is not exhaustive proof against every possible secret file or variable. No environment values are emitted. Host callbacks are deterministic and contain no provider/FM/TinyFish call.

## Architectural concerns (HIGH / MEDIUM)

None: the real maintained relay and bundled MCP server are used. The fake component is the host web callback only. The Python route uses Hermes registration, registry entries and actual native handlers, with no generic client substitute.

## Anti-pattern violations

No separate finding.

## Type / contract issues

Actual E2B **2.46.1** `dist/index.js` and maintained `apps/api/src/services/e2b-factory.ts` were inspected. `commands.run` returns a real CommandHandle when background=true; stdin=true enables sendStdin; wait/kill/disconnect forwarding matches the maintained adapter. Bytes-to-Blob file writes and CommandExitError mapping also match. The relay returns `endpoint`, whereas the probe checks `url`; its explicit bounded configPath fallback correctly recovers the endpoint, so this is not a blocker.

Pinned [registry source](https://github.com/NousResearch/hermes-agent/blob/818c13be1dc4fd28987e1e881a9408224afd4535/tools/registry.py) sorts toolset names and returns callable entries. The expected alphabetical names therefore match. `tool_error` places message text in error. Pinned [handler source](https://github.com/NousResearch/hermes-agent/blob/818c13be1dc4fd28987e1e881a9408224afd4535/tools/mcp_tool_handlers.py) renders ordinary text under result and MCP isError text through tool_error. The maintained server sends the fake host error as JSON text; testing invalid_arguments inside the error string is correct. These source contracts do not establish the installed future image's behavior.

## Edge-case sweep

One retained create promise, no creation retry; late owned resolution triggers idempotent cleanup. Rejected/unknown creation remains failure. Maintained relay source handles late background handles and revokes on stop/failure. SDK kill followed by direct DELETE and GET404 is present; only 404 confirms sandbox deletion. Failed native observation cannot become success through cleanup.

**MEDIUM — native close success is not observed.** Probe lines 100–105, 221–223 set nativeShutdownCalled=true whenever shutdown returns, then allow qualification. Pinned [lifecycle source](https://github.com/NousResearch/hermes-agent/blob/818c13be1dc4fd28987e1e881a9408224afd4535/tools/mcp_tool_lifecycle.py#L193) gathers shutdown exceptions and logs them, and catches the future timeout at lines 211–214 without rethrowing. Therefore the probe can qualify after a swallowed native shutdown failure. The receipt's Called label itself is honest, but cannot satisfy a successful-native-teardown requirement. Before GO, either observe the selected server/session and loop termination with bounded, source-grounded checks, or explicitly narrow qualification to native call path plus attempted native shutdown and confirmed sandbox deletion. Do not report native graceful teardown success solely from this boolean.

## Test quality

Static review only, as assigned. No new runtime success is claimed. Source references were read through native web tooling at the exact pinned revision; no TinyFish research calls.

## Process / done-ness gaps

**MEDIUM — advertised absolute host deadline exceeds implemented guarantee.** Probe lines 124–136 use Promise.race and clear its timer; this bounds awaiting, not process lifetime or cancellation of outstanding SDK work. Late create callbacks can still invoke cleanup after the deadline. Before GO, root must supply a real external 180-second watchdog and retain unknown/cleanup failure evidence, or reword the field/package as a cooperative await deadline. This is a probe execution-envelope issue, not a request to redesign the accepted SDK adapter.

**MEDIUM — output cap is an acceptance check, not a streaming bound.** Probe lines 213–218 inspect sizes after the command completes. E2B CommandHandle appends stdout/stderr during event iteration, before returning the result. The package's 16-KiB max must be described as maximum accepted output, or the diagnostic runner must enforce a real stream limit. Existing relay frame/total bounds remain separate. No accepted product SDK RSS work is reopened here. Literal guest script and deterministic callbacks are small; runtime/import log output remains unobserved.

## Production safety

The 90-second sandbox TTL is explicitly submitted. Cleanup uses only the retained owned ID. File inputs for relay/server are stat-capped; runtime asset and relay config are checked after reads. No new receipt is overwritten during normal initial entry because existence is rejected. Hash verification covers two maintained files, not their full transitive module tree or SDK; root must bind the actual reviewed release tree and actual new image asset, not infer them from this review.

## Suggestions only (LOW)

None.

## Open questions for the parent

Resolve the three qualification/envelope items above, then bind the reviewed candidate release, relay/server hashes, new selector and asset/revision. Any changed script requires a new hash review. No user permission loop is required by this report; root operational authorization already exists.

## Skipped checks (transparency)

No execution, cloud resources, installation/build, live SDK bridge, actual future-image import side effects, production agent dispatch, event normalization, UI/E2E flow or real provider integration was tested. The report does not prove a new image/client works. Product repair/review is separate from this operational review.


## Minimal operational delta re-review — 2026-10-16

**SCOPED GO for the corrected script design only; execution GO remains false pending root bindings.** Reviewed exact SHA-256 `31401bbc71b82c00fbe81c76661ea92d330614c95829f5d3ffe878d7836f6d4f`. Matching package and binding were read; go=false and all six future candidate/image inputs remain null. No probe/test/cloud execution, provider request, installation or product/source edit occurred. This addendum supersedes the three conditional findings above for this narrowed observation scope, not for full native graceful-close qualification.

The earlier deadline and output claims are now honest: the receipt calls 180 seconds a cooperativeHostBudgetMs; the package explicitly describes Promise.race as cooperative awaiting, not process preemption. The 16-KiB limits are maximum accepted output after SDK return; no RSS or in-flight bound is claimed. A hard host lifetime still needs an external watchdog supplied by root at launch if required. No SDK redesign is needed for this correction.

The native oracle now requires shutdown return, no selected-server bookkeeping and no registered manus_web tools, while always writing nativeGracefulCloseProven=false. The resulting status is NATIVE_CLIENT_CALL_PATH_OBSERVED_KEYLESS. The new absence checks match pinned source behavior: [MCPServerRunMixin.shutdown and deregistration](https://github.com/NousResearch/hermes-agent/blob/818c13be1dc4fd28987e1e881a9408224afd4535/tools/mcp_tool_server_run.py#L515) remove registered tools through the per-server all-scope deregistration helper; the lifecycle wrapper then removes selected entries from _servers. The stored server object has a name attribute. Thus neither new check is inherently false on ordinary completed shutdown of this single isolated server. A timeout that leaves entries is appropriately rejected; absence still does not prove graceful transport close, which the new wording expressly declines to claim. The previously unavailable server-run source was successfully read at the same pinned commit via native web on this pass.

E2B bridge methods and maintained relay invocation remain unchanged from the SDK 2.46.1 review. Owned SDK kill, direct DELETE and GET404 remain in finally; missing 404 overwrites the observation status with FAIL_CLEANUP. Unknown create outcome also remains failure. The earlier exact two-tool and error-shape source conclusions still apply.

Root must bind the actual independently reviewed candidate release and relay/server hashes plus the actual new Hermes selector/asset/revision, then perform the separately authorized bounded launch. This review does not approve placeholder bindings or assert that the future image imports, connects, calls or cleans up successfully. No new substantive defects were found in this minimal delta.
