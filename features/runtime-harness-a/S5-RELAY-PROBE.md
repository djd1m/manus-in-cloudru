# S5 SDK relay primitive: fresh bounded proof

2026-10-12 [sanitized receipt](../../docs/evidence/mcp-relay-transport-probe.json). **PASS for transport only.** Installed SDK2.46.1, existing pinned Claude image, one fresh private sandbox, empty injected environment, denied outbound traffic, TTL90s. No FM/TinyFish keys, provider requests, MCP libraries, package installs, VM ports or security-group changes.

A temporary Python standard-library process bound an ephemeral HTTP listener exclusively to guest `127.0.0.1`. SDK started it with `background:true`, `stdin:true`, `onStdout`, and a bounded command timeout. Two concurrent guest HTTP requests emitted nonce/request-ID JSONL envelopes. The host incrementally parsed split stdout chunks, then replied in reversed request-ID order using two `CommandHandle.sendStdin` writes containing partial/coalesced UTF-8 JSONL frames. The response markers were generated on the host and absent from the initial guest script and requests.

Both HTTP clients received200 and the exact host-generated response bytes, verified by byte count and SHA256 without recording marker contents. Reply sizes60/54 bytes; host round trip425ms, guest-client interval156ms. Five stdout callbacks carried389 total bytes. Per-frame limit16KiB, request count2, response waits10s. This exercises ordinary Unicode plus partial/coalesced application frames; it does not certify every possible UTF-8 split, malformed frame or SDK disconnect condition.

Host sent an explicit shutdown frame; command PID1493 exited0 and `handle.wait()` completed. Sandbox was then killed and control GET returned404. `disconnect()` was not used or counted as process termination.

## Implication and limits

The deployed command transport supports the proposed guest-loopback→stdout→host→stdin→guest-response primitive without new public ingress. The source-backed S5 relay proposal has a viable operational transport foundation.

No MCP initialize/list/call protocol, TinyFish response shape, provider quota/auth, four-runtime client integration, task ownership, replay/reconnect, unexpected disconnect, cancellation race, overflow or hostile frame handling was accepted here. These remain implementation/integration gates. No application code changed; probe scripts existed only under temporary host/guest paths, guest files were destroyed with the sandbox.
