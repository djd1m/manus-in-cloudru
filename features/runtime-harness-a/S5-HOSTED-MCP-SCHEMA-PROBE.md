# S5 hosted MCP schema check — measurement limitations

2026-10-12. [Current schema receipt](../../docs/evidence/tinyfish-hosted-mcp-schema-probe.json), [prefix diagnostic](../../docs/evidence/tinyfish-hosted-mcp-body-diagnostic.json), [initial attempt](../../docs/evidence/tinyfish-hosted-mcp-schema-probe-attempt1.json), [invalid second observer](../../docs/evidence/tinyfish-hosted-mcp-schema-probe-attempt2.json). No hosted tool schemas/hashes verified. **No malformed-server-response or provider defect has been established; the provider may work.**

All hosted attempts used canonical `https://agent.tinyfish.ai/mcp`, maintained MCP SDK1.30.0, installed TinyFish CLI0.49.0 standard getApiKey accessor, explicit TLS1 and approved corporate CA. Only initialize/list and protocol notifications were intended; no tools/call, search/fetch, account/wallet queries, guest activity or application changes. Keys/raw response content were never retained. Owned processes were stopped.

## What is actually known

Initialize returned HTTP200 with protocol2025-11-25, initialized notification204, tools/list HTTP200 application/json. Internal boolean checks established the outgoing auth header matched the accessor string. No complete tools/list result reached the SDK before15/60-second deadlines. Observers retained counts1442/5786bytes and a JSON-like UTF8 prefix, without BOM/gzip/zlib signature or declared Content-Encoding in the later diagnostic. Those counts describe received prefixes, **not proven whole responses**. Authentication acceptance, actual tool definitions and the cause of missing completion remain unknown.

## Two diagnostic defects found and corrected in the conclusions

1. `/tmp/tinyfish-mcp-schema-probe.mjs` attempt2 awaited clone.text before returning Response, so an open body could block SDK parsing. Attempt1 did not do this. Attempt2 is invalid for provider diagnosis.
2. `/tmp/tinyfish-mcp-body-diagnostic.mjs` and corrected-schema script called abort.abort and reader.cancel in outerfinally **before awaiting the observer**. Cancel can resolve an outstanding read with done:true, which was incorrectly labelled EOF. JSON.parse on that partial prefix naturally fails. Without causal timestamps the observation cannot distinguish remote completion from local cancellation; previous malformed/incomplete-response assertions are withdrawn.

No further hosted request is authorized or performed as part of this static correction.

## Installed SDK static findings

SDK `client/streamableHttp.js` around385–408 selects parser by response media type: SSE uses incremental handler; application/json awaits response.json (body completion) before validating JSON-RPC and dispatching matching ID. Thus an incomplete/slow JSON body can leave a request pending without a malformed-envelope error. No real response ID was established; requestID1 was sent.

SDK `shared/protocol.js` around670–715 installs the timeout independently, removes pending response handlers and tries notifications/cancelled on timeout. The probe's narrow method allowlist rejected that SDK notification, an additional cleanup divergence; it cannot establish that upstream received cancellation. SDK transport.close around280 aborts its controller. SDK commonHeaders correctly merges requestInit X-API-Key; no evidence of a key-type/header-merge bug.

## Sound next diagnostic design — local verification first

Keep provider traffic disabled while testing this observer against synthetic local fixtures. Return original Response immediately and run a clone observer independently. Use one shared monotonic clock and ordered event records: responseHeadersAt, each chunk {sequence, bytes, cumulativeBytes, receivedAt}, SDK timeout/rejection, local abort requested, observer reader cancellation requested, read-done observed and stream error. Store **no payloads**. Before every abort/cancel/close, synchronously set localTerminationStarted and reason with timestamp; a done observation after that point is locally contaminated and cannot count as remote EOF.

RemoteEOFObservedBeforeLocalTermination may be true only when read returns done while localTerminationStarted is false. Freeze prefix/parse classification at cutoff before cleanup; do not overwrite it from cancellation continuations. For SSE, parse bounded complete events incrementally and stop the observer on the matching response ID without needing EOF; for JSON, full-body parse failure is meaningful only after independently observed remote EOF before local termination. Carry partial/unknown status otherwise. Cancel observer without awaiting tee-cancellation indefinitely; abort/close original transport under the final finite deadline, then boundedly join observers.

Allow only needed SDK protocol methods including notifications/cancelled, with no tools/call; distinguish observer cancellation after a matched event from request cancellation. Record Content-Type/Encoding and declared length if present, actual prefix byte counts and arrival times. Error output is exception class/safe code only. Local fixtures must cover (a) valid SSE event with connection left open, (b) slow/chunked valid JSON completed before deadline, (c) incomplete JSON cancelled locally, (d) remotely closed invalid JSON, and prove cases c/d remain distinct. Only after these pass should root consider one changed hosted diagnostic; no automatic retries or timeout escalation.

Prior product boundary remains: search rejects nested fetch/unknown fields, descriptions are product-owned, and hosted schemas are required before activation. Earlier documentation is not a substitute for verified tools/list. This is a measurement gap, not evidence that TinyFish is unavailable.
