# Same-task MCP protocol observation

Status: root selects the independently proposed existing-server audit route before any paid admission. Not implemented or accepted.

S5B-FR-2/N2 require actual native initialize and live tools/list exactly search/fetch_content in the task sandbox. Current maintained server handles these internally, relay transports only calls, and native parsers do not preserve the catalogue. Existing tool calls and the successful keyless Hermes probe cannot be relabelled same-task catalogue evidence. Native log formats do not provide one supported route across all three clients.

Reuse the existing guest HTTP MCP server and artifact collection/download flow. No new service, provider, route, UI surface, database migration or telemetry framework. Observe only completed initialize/tools/list JSON responses, preserving native requests and responses unchanged. Exclude request params/clientInfo, headers, auth, nonce, environment, tools/call and provider payloads.

Implementation scope: existing packages/sandbox/assets/web-mcp-server.ts; a small colocated protocol observer module only if needed for isolation; focused existing/new sandbox tests. No orchestration growth in sandbox-manager. Product coding remains Autopilot GPT-6 Sol; planning and independent review GPT-6 Astra.

Evidence records method, bounded actual request ID when present, status and actual completed JSON response. Node response wrappers preserve this/overloads/callbacks/return values/backpressure. Capture only finish; aborted, invalid/truncated/oversized/non-200 or mismatched-ID responses are not usable proof. Proposed finite limits:16KiB per response,16 records/256KiB per process, bounded write queue. File I/O must not block the async HTTP path. A single safe failure makes the audit unusable without changing MCP replies; no silent success or unbounded retries.

Use a new private guest directory and exclusive no-follow0600 evidence file, no model-supplied path, preexisting overwrite, secret-derived IDs or relay nonce in evidence. Missing/write-error/overflow state must be distinguishable from valid complete evidence. Positive task copies original server-owned evidence into the existing artifacts directory; observer downloads it through actual UI and verifies initialize capability and tools/list exactly two names/no nextCursor. A model-authored catalogue summary or generic SDK client does not substitute. Same-UID deliberate tampering and proof that client read every byte remain outside this trusted diagnostic scope; retain native copy-command provenance.

Tests: real initialize/list and unchanged ordinary tool replies; split writes/string/Buffer/Uint8Array/end-without-data and callbacks; aborted/error/malformed/nonmatching/oversized/flood cases; secret/request/provider exclusion; owned directory/file refusal and bounded failure semantics. Run appropriate sandbox/MCP tests, typecheck and independent review. Requalify new host-injected bundle keyless against the existing ready Hermes image; no new image/build/template needed. Only then update ops driver and perform bounded model/provider QA.

This closes an existing acceptance-observability gap. It does not add a new product capability or relax N2/N3. Existing failed receipts and all fourteen review conditions remain retained.
