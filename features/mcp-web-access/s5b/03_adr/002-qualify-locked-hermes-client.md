# ADR-002: Qualify one locked Hermes MCP image revision

## Status

proposed — reversible by retaining the current template/build; revisit if optional MCP dependencies cannot be pinned compatibly or source/image observation changes.

## Context

Hermes cached source supports HTTP MCP, but fresh keyless evidence confirms the accepted image lacks mcp and httpx2. Declaring YAML support cannot establish an operational client. S5B-FR-7 and S5B-NFR-3 require accurate availability and an all-three completion claim while keeping ordinary Hermes tasks usable.

## Decision Drivers

1. D1 high: capability claims follow actual observed runtime/package identity.
2. D2 high: task launches are reproducible and never install dependencies opportunistically.
3. D3 medium: retain existing infrastructure and rollback.

## Considered Options

| Option | Strengths | Costs |
| --- | --- | --- |
| Keyless qualification then one locked template revision if needed | Reproducible client; existing VM and rollback | Build/observation work and affected readiness rechecks |
| Per-task dependency installation | Quick experimentation; no initial template rebuild | Network/package drift at launch and unreviewed task mutation |
| Omit Hermes web indefinitely | Avoids packaging changes; preserves offline path | Does not deliver required three-runtime feature |

## Decision

Fresh interpreter qualification is complete: Python3.14.8 lacks mcp/httpx2; four selected MCP files match cached source, and cleanup404 is confirmed in docs/evidence/s5b-hermes-mcp-prerequisite.json. Next qualify the actual parent lock/project metadata before packaging admission. Autopilot authors the minimal compatible locked packaging change; root executes only the separately bounded build operation on existing infrastructure. Record actual package/import, template/build, CLI/launcher/configurator/helper observations. Current image baseline is template `1waf6l4nk5uafh51opiy`, build `87bfee52-5e86-4300-ad57-00cdf45cdd36`, CLI `vunknown (2026.9.24)`; expected818c13 cached modules are subset evidence, not full image attestation.

Until qualification, project availability and launch deny managed web with a package/asset prerequisite reason; offline Hermes remains usable. Changed assets invalidate affected readiness naturally; root performs necessary genuine rechecks. No seed success, per-task pip/uv, hidden PYTHONPATH or new VM.

## Rationale

D1: observed dependencies and native app handshake distinguish configuration support from executable capability. D2: one locked image prevents per-task drift. D3: retained old template permits rollback without creating infrastructure. Omission is an honest intermediate state but cannot satisfy completion.

## Consequences

Positive: native client availability has an auditable reproducible identity.
Accepted downsides: image rebuild may stale personal readiness; required rechecks cost bounded model admissions. Package import alone does not prove protocol/tool registration. Compatible transitive lock must be established, not copied blindly from source extra pins.
Follow-up ADRs: none required now; ADR-001 governs integration transport. After-action owner: root/operator; one month after acceptance or image/source change.

## Confirmation

Method: keyless observed interpreter qualification, immutable packaging review, native manager/guard regression and bounded actual Hermes web task.
Monitoring: existing runtime asset/current-readiness and unavailable reason; retained package/build evidence.
Success metric: absent client refuses web without breaking offline task; qualified image registers exactly the managed toolset, completes real search/fetch cited artifact and cleanup404; changed identity requires fresh readiness.
Owner: Autopilot owns product/packaging changes; root owns build/observation and native evidence; independent Astra reviews.
Load-bearing property: unqualified or stale Hermes capability cannot be advertised or dispatched, and task execution never installs packages.
Required automated checks (planned titles): `refuses unqualified Hermes web while preserving offline launch` in `apps/api/src/__tests__/hermes-runtime-db.test.ts`; `admits only the managed Hermes MCP toolset` in `packages/sandbox/src/__tests__/hermes-manager.test.ts`; `rejects stale Hermes asset web authority` in `apps/api/src/__tests__/web-capability-db.test.ts`.

## Shift-left analysis

Risk HIGH: image metadata can falsely advertise a client. Mitigation: observed import plus actual native protocol/app evidence; no seeded readiness. Under load, same host limits apply. If dependency is unavailable, fail closed for web and retain offline path. Image/package absence and stale identity are testable with controlled descriptor fixtures; true interoperability requires observed native acceptance.

BDD: Given a current offline-capable image without qualified MCP, when availability or launch requests managed web, then report unavailable and dispatch no provider call. Given a new qualified image identity, when old personal readiness is reused, then require the real current check before user launch.

## Actual packaging lineage and choice (C-RISK-2)

Read-only handoff `/tmp/manus-s5b-hermes-packaging-facts.md` identifies historical ready OCI parent `127.0.0.1:5005/agents/hermes-ready@sha256:822b38cec7277f27f9f22e8a28a40ad4cc97643df0711cb5be76fb1a1b2151c0`, followed by the accepted final patched E2B template/build above. Final descriptor imageDigest remains null; parent OCI is not an attestation of final rootfs. CLI remains literal `vunknown (2026.9.24)`.

Historical source is `/Users/dpzhechkov/Documents/2026 AI DEV/e2b-cloudru-feasibility/agent-images/`, not the Manus product tree. `Dockerfile.hermes` performs `uv sync --locked --no-dev` with pinned Python/source, corporate build secrets and no MCP extra. Parent `/opt/hermes/uv.lock` presence/hash/content and actual project extra membership remain unobserved; local build context lacks archive/lock. Source-reported mcp2.0.0/httpx2 2.7.0/starlette1.3.1 is not a verified compatible operational lock.

| Candidate | Qualification required before choosing | Consequence |
| --- | --- | --- |
| Minimal additive layer on qualified existing parent, locked sync with `--extra mcp` | Actual lock and project metadata agree, extra resolves under observed Python3.14.8 without unlocked mutation; preserve installed dependencies and final patched launcher/configurator/helper/rg/PATH semantics | Preferred smallest delta if all conditions hold; record parent and new immutable build identities |
| Rebuild pinned original OCI plus existing E2B patch chain | Reproducible source archive/lock/context, same source pins/build secrets, reapply exact patch semantics and qualify resulting launcher/configurator/helper | Larger but valid fallback if additive parent cannot be used reproducibly |
| Per-task pip/uv or hidden overlay | Cannot satisfy reproducibility/current guard contract | Rejected |

Do not conflate the pre-patch ready OCI with the final E2B template. An additive image from that OCI must reapply the accepted patch; a template-layer approach must prove it preserves the already-qualified final patch. Historical build helper alias validation is fixed to 20261010, so it is a reference path, not an executable S5b command. Autopilot owns any required recipe/helper update in a separately concrete packaging task; no invented product Docker target or unrelated build refactor.

Before root admits a build: read bounded lock/project metadata and preserve hashes; choose exactly one recipe based on observed parent, lock and patch preservation; bind finite resource/deadline to existing VM/build path. This design authorizes no additional keyless sandbox, VM, registry call or build. Record new OCI digest if Docker used, exact template/build, observed CLI/launcher/configurator/helper hashes, actual imports/versions and rollback selector; do not require or claim full-rootfs attestation. Then genuine readiness rechecks and native N1/N2 protocol/call/error evidence are still required. Package import alone never establishes native readiness.

Offline/unqualified and stale-asset cases follow requirements V9/V11/V13. All-three completion remains blocked until Hermes actual native acceptance; no package-only exception.
