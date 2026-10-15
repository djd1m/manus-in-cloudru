# S4c live attempt5 — partial proof, not accepted

2026-10-15,06:34:19–06:34:55 UTC. Exact source **`71bca753c9d3ab0be15220441770d7d1d2324c07`**; [full receipt](../../../docs/evidence/s4c-live-full-attempt5.json). Normal isolated QA API/browser orchestration on this Mac, native OpenCode in Cloud.ru E2B. Overall receipt **FAIL** at `selected_task_completed`; S4c remains unaccepted. This note performs no code, service, provider or database operation.

## Network diagnosis and recovery

[Actual factory observation](../../../docs/evidence/s4c-observed-api-diagnostic.json) recorded DNS-only `allowedOut: ["8.8.8.8/32"]` for the earlier failing application sandbox. It separately confirmed keyless creation and the expected command credential source/model/context/profile. The native failure was UnknownError with `unknown certificate verification error`, no HTTPstatus or peer URL; that message did not establish a missing CA.

[Root-cause assessment](QA-NETWORK-ROOT-CAUSE.md) explains the configuration chain: private partial `.env.live-qa` omitted E2B_ALLOWED_OUT_CIDRS, then dotenv loaded the isolated test `.env` DNS-only value, so the intended config default did not apply. Explicitly restoring the already approved FM+DNS pair `37.44.197.215/32,8.8.8.8/32` and restarting the normal QA API produced the application personal-check success below. No TLS bypass, custom CA, image/security-group expansion or main-service change was used. This is an operator QA setup error, not an established Autopilot product defect or Jira-worthy infrastructure blame.

## What attempt5 proved

- Personal OpenCode check completed with exact48-byte nonce and native authority checks; owned cleanup confirmed/direct404 and UI readiness became true.
- OpenCode per-runtime default mutation succeeded without staling the personal check; the global default remained Claude as intended.
- Selected-source binding and exact recipe revision were saved. Keyless preparation reached step3, exit0, succeeded, with keyless assertions observed and cleanup confirmed/direct404.
- The selected-source user task was admitted. Root's retained event inspection, referenced by the root-cause/repair notes, observed a genuine selected SKILL read followed by glob/bash with the wrong working-directory context. The user task did **not** satisfy completion; a verified terminal stop was missing. A source read is partial consumption evidence, not proof that the private reference/wrapper/exact download scenario completed.

The full receipt records2 FM task admissions and1 keyless preparation admission, not a count of native model HTTP requests: `nativeModelRequestCount` is explicitly unobserved. The selected task's raw CLI exit/HTTP status is not supplied by this receipt and is not invented here. Its `preparation.exitCode:0` belongs to the separate keyless validation, not the failed user task. The planned independent cancellation scenario was not reached after the selected-task failure.

## Resources and retained history

Final direct control lookup returned404 for personal `i5v5hhen6lmfw5080glva`, preparation `iwwho7ric9i7qk5czui9e`, and selected task `ip9na9bwopdde80mj8sng`. Receipt reconciliation found2 owned task admissions, no admission acknowledgement gap, no unresolved owned IDs or late unconfirmed sandbox IDs; allOwnedAbsent=true. QA data remains retained. Do not recast this as a global account inventory or forensic erasure.

The receipt preserves4 prior failed application admissions,1 prior direct authenticated diagnostic and2 prior credentialed native diagnostics. Their failures remain history; recovery does not retrospectively turn them green. Main remains separately accepted S5a54c314.

## Bounded next repair, not a new acceptance claim

[Workspace handoff plan review](WORKSPACE-HANDOFF-PLAN-REVIEW.md) identifies two source mismatches: generated instructions hardcode `/workspace` despite actual nested handoff cwd, and managed external_directory allows `/artifacts/**` but not the existing owned `/workspace/**` tree. The approved repair passes actual cwd to the existing generator, admits only known workspace/artifact trees, and retains a bounded string state.error when native tool output is absent. No global permission bypass or egress/TLS change is intended. The mismatch is source-grounded; null output alone does not prove every missing-terminal cause.

Autopilot Sol turn6 is implementing that bounded repair. Acceptance requires returned-source review, causal local checks and root's authorized selected-source/native artifact/cancel/cleanup evidence. No global OpenSpec, manifest or feature hashes are updated by this partial result.
