# S1 manual harness: fresh UI/live acceptance

2026-10-12, reviewed snapshot `96d89f96-f521-505d-ad13-78353fca1e14`, isolated UI3221/API4221 and test database `manusru_e2e`. [Sanitized receipt](../../docs/evidence/runtime-harness-s1-live-ui.json).

**PASS:** a fresh QA user saved a manual harness through actual browser settings, reloaded its library, selected that harness for one task and ran live Claude/E2B with `MiniMaxAI/MiniMax-M2.5`. Only the harness instructions supplied the exact output path/marker; task text requested execution of the selected instructions without duplicating the marker. The completed task snapshot retained the selected revision/model, and the real browser download matched exact expected bytes. Task reload retained snapshot/download. Editing the library instructions afterward did not change the completed task snapshot. The task override left the default preference unchanged.

The FM key input cleared after saving. Credentials, raw prompts, screenshots, traces and full event streams were not exported. A unique QA user and its task/harness/settings/session data were removed from the test database after completion. The sole newly observed sandbox was absent on control GET (404), confirming application cleanup; no other sandbox was killed.

Scope: S1 manual Claude instructions through actual UI and live provider. This does not accept import/preparation pipelines, other production runtime adapters, MCP, cancellation or invalid-key paths. The separate four-image native diagnostics do not widen this S1 acceptance claim.
