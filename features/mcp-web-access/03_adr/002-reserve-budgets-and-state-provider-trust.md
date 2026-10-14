# ADR-002: Reserve durable attempt budgets and state remote-fetch trust

## Status
proposed implementation of reviewed host-policy constraints; root accepted shared-account/local-cap and external-fetch trust policy; actual S3/S4 source and implementation gates remain.
## Context
One provider credential serves multiple owned tasks. Timeouts can hide provider work; a provider fetch resolves remote target DNS and redirects beyond host control. FR-4/FR-5/FR-6 require honest bounded spending and trust boundaries.
## Alternatives
| Option | Benefit | Cost |
| --- | --- | --- |
| Single account serialization with request-receipt sums, no retries/refund unknown | bounded conservative admission across concurrency/restart | some unused reservations remain consumed |
| In-memory per-task counter/provider usage polling | simple | resets/races, cannot prevent global overspend |
| Full owned crawler/proxy for target enforcement | direct control over remote fetch path | new platform outside requested2tool scope |
## Decision
Reserve before every attempt/URL in existing DB, key duplicate requests by bound task/generation/request ID, no automatic retry/replay/refund unknown. Reject unsafe user URL forms and nested fetch; host only connects to fixed provider endpoints. Remote target DNS/redirect enforcement is a root-accepted external-provider trust limitation, never implied by finalUrl checks. Root permits existing shared host credential: task20search/30URLs and finite service-local pool100/100, no automatic resets and no account billing/no-overage promise. No dedicated/unfunded-account prerequisite.
## Consequences
Conservative quotas may reject work after unknown outcomes, but do not falsely restore spent capacity. Local request abort does not prove upstream billing ceased. Account key rotation cannot reset consumed allocation. The minimal initial product pool has no automatic daily reset; operator cap amendments preserve historical counters. No full crawler added. Reconsider with actual required provider guarantees or measured budget reconciliation needs. Root owns policy decision and review at first pilot.
## Confirmation
Method: realDB concurrent reservation/dedup/restart tests, fake provider partial/error/timeout bodies, safe root bounded provider loop. Success: no double spend, no overspend, no false body completion/SSRF claim. Owner coder/Astra/root. Precise test paths await accepted source; no provider error/quotas proven by success-only prerequisite.

Root simplification: account-policy row lock protects indexed receipt sum+reserve, including both task and global caps; no independent task/global counters or refund subsystem at this pilot scale. Retain accounting receipts across task deletion, strip URL fragments before canonical dedup, and preserve consumed totals on key rotation/cap increase.

Concrete S5a confirmation targets (2026-10-15): apps/api/src/__tests__/web-budget-db.test.ts, apps/api/src/__tests__/web-capability-db.test.ts, apps/api/src/__tests__/tinyfish-provider.test.ts. Their tasks are in06_implementation_plan.md; this binds implementation validation, not a test-pass claim. S5b adds remaining-runtime acceptance later.
