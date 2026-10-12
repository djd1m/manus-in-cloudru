# ADR-002: Reserve durable attempt budgets and state remote-fetch trust

## Status
proposed implementation of reviewed host-policy constraints; activation depends on root-approved account/quota/no-overage terms.
## Context
One provider credential serves multiple owned tasks. Timeouts can hide provider work; a provider fetch resolves remote target DNS and redirects beyond host control. FR-4/FR-5/FR-6 require honest bounded spending and trust boundaries.
## Alternatives
| Option | Benefit | Cost |
| --- | --- | --- |
| Atomic global+task counters and request receipts, no retries/refund unknown | bounded conservative admission across concurrency/restart | some unused reservations remain consumed |
| In-memory per-task counter/provider usage polling | simple | resets/races, cannot prevent global overspend |
| Full owned crawler/proxy for target enforcement | direct control over remote fetch path | new platform outside requested2tool scope |
## Decision
Reserve before every attempt/URL in existing DB, key duplicate requests by bound task/generation/request ID, no automatic retry/replay/refund unknown. Reject unsafe user URL forms and nested fetch; host only connects to fixed provider endpoints. Remote target DNS/redirect enforcement is an explicitly accepted external-provider dependency or activation blocker, never implied by finalUrl checks. Dedicated account/caps/no-overage or explicitly approved unfunded hard-cap pilot precede enablement.
## Consequences
Conservative quotas may reject work after unknown outcomes, but do not falsely restore spent capacity. Local request abort does not prove upstream billing ceased. Account key rotation cannot reset account window. No full crawler added. Reconsider with actual required provider guarantees or measured budget reconciliation needs. Root owns policy decision and review at first pilot.
## Confirmation
Method: realDB concurrent reservation/dedup/restart tests, fake provider partial/error/timeout bodies, safe root bounded provider loop. Success: no double spend, no overspend, no false body completion/SSRF claim. Owner coder/Astra/root. Precise test paths await accepted source; no provider error/quotas proven by success-only prerequisite.
