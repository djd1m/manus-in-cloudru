# Retained QA full20 baseline design

2026-10-18, independent Astra. **PLAN-GO only; execution GO=false.** This design authorizes preparation of a collector for later exact-byte review, not DB/network/startup/admission operations. No product/source change or DB action was performed to create this note.

The new baseline must assert only: **20 tasks were observed twice now with identical safe projections.** It cannot prove unchanged event/artifact metadata for the last four tasks since the historical run. No immutable full20 historical manifest exists.

## Inputs and historical binding

Bind exact SHA256 of the immutable startup receipt covering16 historical task IDs/metadata and the four-task continuation receipt covering four further IDs and known outcomes. Require their exact disjoint union of20 task IDs, the expected owner, runtime/purpose and known terminal/cleanup outcomes. Do not silently replace these expected IDs with current DB contents.

Compare the original16 against every historical metadata field actually available. For the last four, compare only historically retained IDs/owner/runtime/outcomes/cleanup facts; label newly collected event/artifact row metadata as first observed now. Preserve all failed attempts and immutable receipts unchanged.

## Collector transaction and consistency protocol

Use two separate bounded REPEATABLE READ, READ ONLY transactions, each producing an internally consistent projection. Explicitly set the transaction mode before SELECTs. Use statement/transaction/read-size limits and a fixed short interval between observations; no retries that silently select a later convenient snapshot. Canonically sort rows and keys, serialize deterministically, and retain timestamps, projection schema version, exact collector/input hashes and SHA256 for each safe projection.

Require byte equality between the two projections after excluding only observation timestamps explicitly defined outside the projection. Any row/count/state difference is STOP, not a reason to rebase expectations. A logical client timeout may leave an underlying read in flight; do not perform dependent work or claim acceptance after timeout.

## Safe retained fields

- Tasks: ID, owner ID, purpose, runtime, status, created/started/completed timestamps, original execution deadline, cleanup/create outcome, lifecycleVersion; only explicitly allowed runtime/asset/adapter/parser/source-version identifiers from executionSnapshot. Never retain or hash the entire snapshot.
- Events: event ID, taskId, sequence, type, createdAt, plus per-task counts. No data payload, prompt, output, arbitrary error text or hashes of those values.
- Artifacts: artifact ID, taskId, safe type, size and timestamps; an existing stored report SHA only for explicitly identified acceptance artifacts. Do not read artifact contents, arbitrary names/paths or provider payloads to build this baseline.
- Personal checks/settings: check/task/runtime IDs, status, generation, checkedAt; enabled/settingsVersion/latestCheckId/defaultHarnessId. Do not create checks or import readiness success. Readiness is verified separately through the existing source-grounded comparison, not inferred from this projection alone.
- Web receipts: ID, taskId, account ID, tool, status, search/fetch units, createdAt and settledAt. Exclude arguments, argument digests, outcomes and provider payloads.
- Account: exact expected ID/revision, enabled, caps4/4, spend3/3,6 completed receipts; schema-wide reserved/dispatched0. Include counts of unresolved/active task/check/preparation work and require zero.
- Migrations: migration names/checksums. FM identity: model/configuration generation only. Main account: bounded policy/spend invariants without credentials or unrelated task data.

No session tokens, credential/ciphertext, raw prompts, environment values, arbitrary exception strings or secret-derived hashes enter the output. Ownership IDs stay only in the private evidence scope. Hash the safe canonical projection, not hidden payloads.

## Required honest result fields

Retain distinct findings rather than a generic historical-unchanged claim:

- historical16MetadataCompared
- last4HistoricalIdsAndOutcomesCompared
- historicalLast4EventArtifactContinuityProven=false
- freshFull20ProjectionStable
- baselineObservedAt and projectionSha256
- exactHistoricalInputHashes, collectorSourceHash and projectionSchemaVersion
- independentReviewStatus=pending until actual review

Expected current totals20tasks/5checks/6completed receipts/spend3/3, cumulative user13/personal4/preparation0 under caps4/4 are requirements, not values to rewrite from whatever is observed. Check rows and cumulative personal admission attempts are different measures.

## Use and stop conditions

After successful actual collection and independent review, this is sufficient as a **new pre-startup conservation reference**: compare it immediately before startup, after startup reconciliation and after the one N2 task. It is not a retroactive historical attestation. Preserve its observation times and coverage limitation in final QE.

Stop on projection mismatch, unexpected ID, missing historical row, changed known16 metadata, changed known last-four outcome, active/unresolved work, open receipt, spend/cap/account mismatch, readiness/credential-generation drift, migration drift or main-account change. Do not reset/reconcile/mutate DB, silently rebase totals, add a check, create a replacement task or enable startup/admissions.

Store this new manifest separately with exact immutable input links; never backfill fields into historical receipts. The collector package must remain GO-false until independently reviewed. Actual startup/admission still requires the separate operational gates and one-task budget.
