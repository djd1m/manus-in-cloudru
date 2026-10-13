# ADR-001: Repair within accepted S4b boundaries
## Status
Proposed bounded repair applying parent ../.. /03_adr/001-add-codex-to-existing-runtime-boundary.md; no new architectural mechanism.
## Context and decision
Returned code violates several already-approved runtime/default/status/staging constraints. Fix the existing shared services/components and strengthen behavioral tests, rather than add a new runner/registry/state store. Keep one lifecycle and runtime-specific identity, and distinguish selected native setup from inactive material.
## Consequences
Accepted downside is additional regression work across existing shared paths. No new runtime/VM/proxy/billing scope. Root reviews final source and retains prior failed evidence.
## Confirmation
Method: real DB default/owner/runtime negatives, causal UI flows, actual chunk callback and staging fixtures, root final suites. Success: all cited counterexamples fail safely or complete intended operation without fallback. Owner: Autopilot tests, independent Astra reviews, root acceptance. Monitoring: required S3/S4a/Codex gates. Required tests: apps/api/src/__tests__/codex-runtime-db.test.ts; packages/sandbox/src/__tests__/codex-runtime-adapter.test.ts; packages/sandbox/src/__tests__/sandbox-manager.test.ts; e2e/codex-runtime.spec.ts.
