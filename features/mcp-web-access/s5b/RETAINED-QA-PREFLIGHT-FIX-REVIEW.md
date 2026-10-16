# Retained QA preflight fix — independent source review

**SCOPED GO: read-only retained-QA preflight and subsequent private config preparation only, after root binds accepted source and supplies the corresponding GO flags. No service startup, migration, task admission or model/provider GO.**

Independently read previous RETAINED-QA-PREFLIGHT-PRE-REVIEW.md, current complete scripts and actual `reconcileWebRequests` source. Verified actual SHA256:

- preflight.cjs: `c18e73d88b5a061c4169ed82d3cd8beb7fc818570ca13ce2e34087e6f3e8c9f5`.
- prepare-env.mjs: `ae804a0340648136e0fbc544ff00c726a78e5fea1a20ccba7da59aae0adc53a2` (unchanged from prior review).

The MEDIUM reconciliation-coverage gap is closed. New count has only `status in ['reserved','dispatched']`, without an account predicate, matching the candidate startup reconciler's entire-schema open-receipt selection. `reconciliationCandidates.webReceipts` now uses this count and READY requires zero. Therefore an open receipt on another account yields STOP_RETAINED_QA_DRIFT. Retained-account count remains separately recorded; two completed receipts/spend1/1 baseline is preserved. The unchanged private-env script also requires `reconciliationCandidates.webReceipts === 0`, so it consumes the strengthened condition.

Actual binding still has preflightGo=false, envGo=false, candidateRoot=null, sourceCommit=null. Hash checks match current binding. Scripts remain fail-closed and were not executed by reviewer. All observed Prisma operations are reads; private receipt/config writes remain bounded to the intended directory, with secret projections excluded and qa.env exclusive-create0600. No DB/API query, startup or credential read/decryption was performed in this review; only script/source bytes and nonsecret binding were inspected.

Port checks remain point-in-time, not exclusive future ownership. Fresh retained-schema ownership, migration compatibility and final accepted source/build binding remain separate startup gates; this fix does not satisfy them. Config preparation does not mutate account caps: later startup sync is a distinct deliberate action. No native/E2B/model acceptance inferred.
