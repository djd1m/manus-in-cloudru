# ADR-001: Use fixed host REST operations behind task MCP relay

## Status
proposed implementation of root-accepted S5-HOST-PROVIDER-ADR.md; no activation. Revisit for measured relay limits or an actual provider contract change.
## Context
Runtime clients need MCP, while two fixed provider operations do not require a second upstream session/discovery layer. Existing SDK transport and official REST prerequisites are boundedly observed. FR-1/FR-2/FR-3/FR-7 need minimal reachable integration with server-only credential.
## Alternatives
| Option | Benefit | Accepted cost |
| --- | --- | --- |
| Guest loopback MCP, SDK relay, host fixed REST | no new ingress/service/token stack; verified REST methods | managed relay lifecycle/framing and host availability |
| Same guest relay, hosted provider MCP | upstream protocol abstraction | second initialize/session/discovery/cancellation layer unnecessary for2tools |
| New reachable HTTP gateway/reverse tunnel | conventional direct client route | deployment/routing/firewall/token surface, unnecessary after SDK transport proof |
## Decision
Choose first option. Exactly search/fetch_content with product schemas, server provider key, maintained own MCP library, bounded typed HTTP and no implicit retry. Call existing host domain service directly from bound SDK handle. Hosted-MCP diagnosis is inconclusive, not decision rationale that provider is broken.
## Consequences
Accepted downside: host must stay connected, finite buffers/throughput and explicit transport errors; no transparent restart/replay. Reconsider after measured latency/availability constraint, not hypothetical scale. Root reviews after first all-runtime live matrix. No new public ports, provider key in guest or billing/automation tools.
## Confirmation
Method: real MCP/fake provider tests, relay framing/cancel tests, authorized all-runtime TinyFish→native result→cited artifact loop. Success: exactly2tools, no secret/extraneous op, no fallback, cleanup confirmed. Owner coder/Astra/root respectively. Final exact test paths and targets deferred until accepted S3/S4; no K2 or acceptance PASS claimed.

Concrete S5a confirmation targets (2026-10-15): packages/sandbox/src/__tests__/web-mcp-server.test.ts, packages/sandbox/src/__tests__/mcp-relay.test.ts, apps/api/src/__tests__/tinyfish-provider.test.ts, e2e/mcp-web.spec.ts. Their tasks are in06_implementation_plan.md; this binds implementation validation, not a test-pass claim. S5b adds remaining-runtime acceptance later.
