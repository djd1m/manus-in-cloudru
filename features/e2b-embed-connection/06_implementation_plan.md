# E2B Embed connection implementation plan

Inputs read: 01_requirements.md; 03_adr/001-explicit-embed-proxy.md; 03.5_quality_risks.md; 05_architecture.md; source config/factory; installed SDK 2.46.1; public Compose Ports/SDK environment docs.

- [x] Implement AC-401 under ADR-001: Live configuration supports explicit E2B_API_URL and E2B_SANDBOX_URL with no E2B_DOMAIN; API key and explicit template remain required. Domain mode remains valid with an explicit private domain and no sandbox proxy URL.
- [x] Implement AC-402 under ADR-001: Both URLs accept only HTTP(S), reject embedded credentials/query/fragment and hosted e2b.app/e2b.dev names after case/trailing-dot normalization; optional domain receives the same hosted-name rejection. HTTP loopback SSH forwards remain usable.
- [x] Implement AC-403 under ADR-001: The E2B factory forwards explicit apiUrl and sandboxUrl to SDK 2.46.1; domain is optional only in explicit proxy mode. The control credential remains outside sandbox env; missing transport fails closed instead of selecting public endpoints or demo.
- [x] Implement AC-404 under ADR-001: Operator-specified template selection, including a verified tag when present, is forwarded unchanged; no historical template/build ID is a runtime default. A manifest buildId is provenance, not automatically a template tag or proof of the running build.
- [x] Implement AC-405 under ADR-001: Readiness reports configuration completeness only. Tests prove proxy/domain forwarding and invalid/missing configuration without claiming reachability or a live sandbox run. Operational evidence distinguishes tunnel, API, command/file traffic and FM execution.

- [x] Verify A1/A2/A3 in `apps/api/src/__tests__/e2b-connection-config.test.ts`: explicit proxy without domain, backward-compatible domain, missing selector, invalid normalized hosts and URLs.
- [x] Verify A1/A4 in `apps/api/src/__tests__/e2b-factory.test.ts`: API/data endpoint and tagged template preserved; FM env contains no management secret.
- [x] Verify A2/A4 in `apps/api/src/__tests__/task-endpoints.test.ts`: unconfigured live remains rejected; health only reports completeness.
- [x] Run relevant API tests/typecheck, then independent Astra review on final diff; existing auth/task ownership regression remains intact.
- [x] Reconcile OpenSpec delta, earlier AC-201 wording, README/env example and drift manifest/acceptance map after tested changes; record actual commands/results, retain live NOT-CHECKED until real evidence.

EXPECTED_CODE_TARGETS:
- apps/api/src/config.ts
- apps/api/src/e2b-connection-config.ts
- apps/api/src/app.ts
- apps/api/src/services/e2b-factory.ts
- apps/api/src/__tests__/e2b-connection-config.test.ts
- apps/api/src/__tests__/e2b-factory.test.ts
- apps/api/src/__tests__/task-endpoints.test.ts
- .env.example
- README.md
- DEVELOPMENT_GUIDE.md
- docs/evidence/feature-manifest.json
- scripts/docs-drift.mjs

K1 proposed module: e2b-connection-config; exports: privateE2bConnectionSchema, missingPrivateE2bConnectionFields. Receipt docs/evidence/e2b-embed-name-check.json uses installed source-name checker with generic workspace census; stock dz scanner was inconclusive due layout. Existing public liveSandboxConfigMissing may delegate to the pure helper to preserve callers. If coder chooses additional names, recheck them before writing.
K2: installed check-plan-completeness.mjs --tier=M --require-requirements. All endpoint/config changes stay local/reversible; this plan does not authorize new cloud resource operations.
