# Proposed requirements delta

These umbrella scenarios are planning summaries, not acceptance evidence. Accepted S1/S2 and source/live-accepted S3 are defined by the separate runtime-harness-manual, harness-source-import and harness-preparation scoped specs; S3 main is activated with recorded health/browser smoke. S4a personal Claude readiness is separately source/live-accepted in personal-runtime/spec.md with recorded main activation; remaining adapters/S5/B-C remain future. The implementation SHALL use shared server-owned domain contracts for A and future B/C.

Scenario RH-1: Given two users, when one reads/changes/selects another's revision or validation, then access is refused before execution and no content is returned.
Scenario RH-2: Given saved defaults, when task overrides a pair and reloads, then next default remains unchanged; running snapshot survives edit/delete.
Scenario RH-3: Given valid upload/public commit, when previewed then confirmed, then exact pinned content is preserved without execution; hostile archives/URLs are refused.
Scenario RH-4: Given recipe steps with cwd/env, when validated, then a fresh keyless sandbox executes in order; failure prevents later steps; result separates preparation from cleanup.
Scenario RH-5: Given prior success, when revision/runtime/template/policy changes, then status is stale and server rejects stale readiness.
Scenario RH-6: Given cancel/timeout/kill failure, then no agent begins after cancellation and unresolved cleanup remains visible and reconciled.
Scenario RH-7: Given selected runtime and native harness, when actual task runs, then that CLI loads only active native profile, preserves chosen model and emits normalized result/artifact; unavailable runtime cannot fall back.
Scenario RH-8: Given external search/fetch capability, when invoked, then task ownership/global budgets apply and shared credential is absent from guest; results preserve sources and errors.

S2 clarification (accepted scope is governed by harness-source-import/spec.md): preview confirmation is owner-bound, expiring and idempotent, using retained exact bytes without refetch. Changing label/overlay retains imported source identity; replacing source creates a new revision and cannot alter a submitted task. Public pinned Git initially uses explicit GitHub/GitLab.com host adapters. Passive selected source plus sibling reference reaches actual task; executable or unknown composition is preserved but refused by task/default APIs until supported preparation exists. Old v1 task snapshots remain readable. S2 evidence is now recorded; this umbrella text is not a substitute for its scoped acceptance. Explicit checked S3 recipes extend eligibility without reclassifying source as passive.
