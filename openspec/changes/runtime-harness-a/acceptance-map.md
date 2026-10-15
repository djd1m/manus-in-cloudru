# Planned acceptance map — not evidence

| Scenario | Planned proof | Owner |
| --- | --- | --- |
| RH-1 / RH-2 | harness-selection/library API + real DB + runtime-settings UI tests | Autopilot; root live |
| RH-3 | hostile import fixtures + real pinned import UI flow | Autopilot; root live |
| RH-4 / RH-5 / RH-6 | harness-preparation/validation tests + real keyless sandbox/cleanup receipt | Autopilot; root live |
| RH-7 | runtime-adapter tests + per-runtime current model/live artifact matrix | Autopilot; root live |
| RH-8 | web-capability quota/ownership tests + actual MCP call receipt | Autopilot; root live |

After each tested slice allocate canonical AC IDs and update existing central acceptance-map and manifest together. Future tests are intentionally not inserted into docs/evidence/feature-manifest.json before they exist and run.

## S4b integrated-source mapping

Canonical AC-052–058 map Codex runtime identity/defaults/material, native config/events, selected roots and managed check/artifact/cleanup to existing tests in the [central map](../cloudru-manus-web/acceptance-map.md) and manifest. [Scoped contract](specs/codex-runtime/spec.md) and [ledger](../../../docs/evidence/runtime-codex-validation.md) record accepted f297958 source and current [S4b CUTOVER_PASS](../../../features/operations/s4b-release-staging/CUTOVER-RECEIPT.json), retaining failed strict supplemental criteria. This does not mark all RH-7 runtimes accepted.

## S5a scoped mapping

AC-059–064 map Claude-only host authority, strict provider operations, durable accounting, cancellation/recovery, bounded relay and native source/artifact delivery to the [central map](../cloudru-manus-web/acceptance-map.md). [Contract](specs/claude-web-access/spec.md) and [ledger](../../../docs/evidence/claude-web-access-validation.md) bind accepted source4af6bef/published54c314 and scoped live evidence; S5a integrated verification and separate main cutover passed. SDK retained-memory and provider trust qualifications remain part of acceptance.

## S4c scoped mapping

AC-065–072 map owned readiness, defaults, v6/history, native config/handoff/source union, terminal truth and cleanup to the [central map](../cloudru-manus-web/acceptance-map.md) and [contract](specs/opencode-runtime/spec.md). Exactebd3986 local/scoped live acceptance preserves attempt6 FAIL; separate OR/readback/cancel evidence closes the agreed scope. Native skill-tool/discovery remains unproved. Integrated verification follows generated evidence and docs:check; observed integration baseline on2026-10-15 is S5a54c314.

Verification authority: integrated verification is established only by the generated [feature-hashes record](../../../docs/evidence/feature-hashes.json) and `npm run docs:check`, not this static document. Operational baseline observed at integration on2026-10-15: [S5a54c314 cutover](../../../features/operations/s5a-release-staging/CUTOVER-RECEIPT.json). Subsequent activation is established by the latest applicable operations receipt; this document does not assert an S4c cutover.
