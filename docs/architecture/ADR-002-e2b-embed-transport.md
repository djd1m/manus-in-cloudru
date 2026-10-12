# ADR-002: Extend the existing E2B factory with an explicit Embed sandbox proxy

## Status
Accepted for implementation. Runtime and live verification pending.

## Context
Public Embed compose exports E2B_API_URL on 3000 and E2B_SANDBOX_URL on 3002. Installed E2B 2.46.1 ConnectionConfig uses explicit sandboxUrl for both controller and direct sandbox traffic. Current app requires E2B_DOMAIN and omits sandboxUrl in makePrivateSandboxFactory, so the documented Embed topology is not represented faithfully.

## Drivers and options
Reuse the existing Next/Fastify/Prisma/E2B boundaries. Alternatives: fabricate a domain for a loopback proxy, mutate cloud ingress, or explicitly pass the SDK's existing sandboxUrl option. Choose explicit transport configuration; domain deployments continue unchanged.

## Decision
Add optional E2B_SANDBOX_URL, with domain required only if sandbox proxy URL is absent. Validate both endpoint origins and domain in a small pure config module; preserve one runtime factory. Keep management key private and personal FM env unchanged. Forward exact operator template selector, including an independently verified tag when supplied; do not guess a tag from buildId.

## Consequences
A complete configuration is not a reachable service. SSH forward lifecycle belongs to the operator/root process, not an implicit app service. Plain HTTP is acceptable on loopback protected forwards; external transport requires the operator's protected route/TLS. Native domain routing still requires DNS/TLS. Build provenance is not attested by SDK sandbox creation responses. No migration or new distributed component is needed.

## Confirmation
1. `apps/api/src/__tests__/e2b-connection-config.test.ts` covers proxy/domain completeness and URL/domain negative cases.
2. `apps/api/src/__tests__/e2b-factory.test.ts` captures exact apiUrl/sandboxUrl/domain/template and separates the control key from sandbox env.
3. `apps/api/src/__tests__/task-endpoints.test.ts` retains no-config rejection before sandbox creation; health completeness must not imply reachability.

## Reconsideration trigger
Revisit only if the operator needs automatic tunnel supervision or a new authenticated reverse-proxy topology; that would be a separate feature.
