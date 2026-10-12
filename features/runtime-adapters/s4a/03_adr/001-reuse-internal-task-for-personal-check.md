# ADR-001: Run personal Claude checks through the existing task lifecycle

## Status
proposed concrete S4a implementation of root-approved personal-check/generation/CAS/no-TTL policy; review before dispatch. Revisit if independent worker execution becomes necessary.
## Context and drivers
S3 has durable Task lifecycle and HarnessValidation, no generic job platform. Adding a third copied sandbox runner would repeat race/cleanup fixes. Need owned explicit personal checks, no prior-PASS circularity and no user-accessible bypass. Supports FR-2/FR-3/FR-4/FR-5/NFR-1.
## Options
| Option | Benefit | Cost |
| --- | --- | --- |
| Internal Task purpose + focused PersonalRuntimeValidation identity/result | reuses actual deadlines/cleanup/artifacts/interrupt | normal task routes/list must filter purpose; trusted creation path must be private |
| Copy S3 validation runner and cleanup columns | isolated check service | repeats lifecycle recovery/race logic |
| Generic workflow/job bus | future extensibility | new platform without present need |
## Decision
Choose internal Task for execution/resource state, focused personal row/latest pointer for account semantics. Short owner transaction captures exact credential/check identity; no network DB lock. New key/model generation and exact-attempt CAS gate readiness; no periodicTTL. Shared admission with recipe checks. Check must genuinely invoke Claude and confirm exact artifact+cleanup before readiness; no seeded migration PASS.
## Consequences
Accepted downside: internal tasks need filtering and private server-only creation; host restart ends work and reconciles cleanup, no replay. Upstream access can change after check; settings-after-authorization does not retroactively stop captured launch. Root verifies UI/account flow and reviews after first pilot.
## Confirmation
Method real DB/API concurrency, server-boundary negative tests and root native check. Owner Autopilot tests, Astra independent review, root live. Success: direct task request cannot create internal purpose, checkA callback cannot revokeB, cleanup slot/deletion preserved, transaction completes before network. Monitoring: required regression suite. Required checks: apps/api/src/__tests__/personal-runtime-validation-db.test.ts and apps/api/src/__tests__/runtime-launch.test.ts.
