# ADR-001: Authorize runtime launches with exact personal check identity

## Status
proposed implementation of root-accepted policy; reversible before accepted S3 integration. Revisit if distributed launch workers or external instantaneous revocation become required.
## Context
Operator images can run a native sample while another user's key/model fails. Credentials change and asynchronous check/task callbacks race with newer checks. FR-2 through FR-5 require truthful account eligibility without extra provider calls by default.
## Drivers and alternatives
| Option | Benefit | Cost |
| --- | --- | --- |
| Personal checks with generation+attempt CAS and short serialized launch capture | explicit user control, reproducible authorization ordering | asynchronous state and migration; no instant upstream-health guarantee |
| Operator-global ready flag | minimal UI/schema | no proof for user's credential/model, stale cross-account claims |
| Mandatory periodic paid TTL checks | detects some changes later | provider cost/background work, still no guarantee between checks |
## Decision
Use owned latest personal check identity and random settings generation. Owner-serialized short launch authorization captures exact authority; release DB lock before remote work. Later settings changes affect later launches. No mandatoryTTL/background checks; show checkedAt and explicit recheck. Late callback must CAS exact current check+enabled/settings version, not just generation. Reuse S3 cleanup/admission.
## Consequences
No fabricated readiness; accepted downside is upstream access can change between explicit check and call, and already-authorized launches may proceed after settings change. Observed definitive matching failures invalidate safely; generic400/transport failure cannot be labelled revoked key. Root reviews after first account walkthrough. Follow-up ADR only for changed revocation/worker requirements.
## Confirmation
Method: realDB/API concurrency and browser state tests plus per-user live native check. Owner: coder tests, Astra independent review, root live. Success: old A failure cannot revoke B under same generation, disable wins over late result, launch ordering deterministic and no lock held over network. Monitoring: repeated acceptance suite. Provisional test allocation: account runtime validation integration tests; final exact path deferred until S3 source refresh and K2. No automated check is claimed run.
