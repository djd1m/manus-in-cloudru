# ADDED Requirements

## Requirement: AC-201 — Self-hosted destination
Live execution SHALL explicitly configure the self-hosted E2B API URL, control credential, template selector and either a private sandbox proxy URL or a private domain.

### Scenario: Self-hosted destination
- GIVEN live mode with a capturing E2B factory
- WHEN a task is launched, then required live configuration is removed
- THEN factory options select the configured private installation; absent configuration fails without using a hosted default

## Requirement: AC-202 — FM invocation and streaming
The sandbox SHALL receive only task-scoped FM credentials/model and use the documented research-compatible CLI contract.

### Scenario: FM invocation and streaming
- GIVEN a synthetic owner key and stream-json split in the middle of a JSON record
- WHEN the factory options and resulting event stream are observed
- THEN FM environment is correct, control credential is not injected, and the split message is emitted once with intact content

## Requirement: AC-203 — Failure and cleanup
CLI command rejection or nonzero exit SHALL cause task failure and SHALL NOT be converted into a successful fallback result.

### Scenario: Failure and cleanup
- GIVEN a sandbox command that emits a result then exits nonzero, and another that rejects
- WHEN both task executions settle
- THEN both task statuses are failed; cleanup destroys each created sandbox, including cancellation paths

## Requirement: AC-204 — Durable owner-only artifacts
Artifacts SHALL be durably collected before completion and destruction, bounded by storage limits, and downloaded only by their owner.

### Scenario: Durable owner-only artifacts
- GIVEN a task with a text and binary artifact and a final CLI result preceding collection
- WHEN execution completes, sandbox is destroyed and the owner downloads files
- THEN downloads preserve bytes; another user is denied; traversal/oversized artifacts are refused; completed is persisted only after successful collection

## Requirement: AC-205 — Execution mode truthfulness
Demo mode SHALL be explicit and visible, and SHALL NOT be selected by missing live configuration.

### Scenario: Execution mode truthfulness
- GIVEN explicit demo mode and a separate live configuration with missing credentials
- WHEN the local journey is tested and live creation is attempted
- THEN demo evidence is labeled synthetic/local; live fails clearly; no live Cloud.ru or production acceptance is asserted

