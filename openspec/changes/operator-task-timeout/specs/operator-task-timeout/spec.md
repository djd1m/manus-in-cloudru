# ADDED Requirements

## Requirement: AC-601 — Single operator budget
The system SHALL use TASK_TIMEOUT_MS, default3600000ms, as the new-task operator execution budget; strict whole decimal milliseconds must be between60000 and86400000 inclusive. Invalid values SHALL fail startup configuration.

### Scenario: Default and invalid settings
- GIVEN no timeout env value
- WHEN config is loaded
- THEN resolved budget is3600000ms
- GIVEN malformed,zero,negative,fraction or over-limit value
- WHEN config is loaded
- THEN startup validation rejects it rather than silently truncating it

## Requirement: AC-602 — Consistent timeout consumers
The system SHALL pass the same resolved budget into sandbox TTL, CLI command timeout and generated agent context.

### Scenario: Custom duration
- GIVEN TASK_TIMEOUT_MS=5400000
- WHEN a new task executes against a capturing sandbox factory
- THEN factory and CLI receive5400000 and context describes90min; no600000 fallback remains

## Requirement: AC-603 — No tariff-dependent execution
The task runtime SHALL NOT derive execution timeout from free/starter/pro/business or other payment plans. This fix SHALL NOT introduce per-client quota management.

### Scenario: Personal FM execution
- GIVEN an authenticated owner with its own FM settings and valid sandbox configuration
- WHEN the task is submitted
- THEN the operator budget governs execution independently of any legacy auth plan field

## Requirement: AC-604 — Safe activation and honest limits
The change SHALL preserve failure/cancellation/cleanup semantics and apply to new executions after safe activation. Existing SDK command deadlines SHALL NOT be described as extended by a config edit or sandbox TTL change.

### Scenario: Existing user task
- GIVEN an active task with a600000ms SDK stream and a separately extendable sandbox TTL
- WHEN operator settings are changed for future tasks
- THEN no active task is restarted or rewritten, and any emergency preservation is reported separately from completion or timeout extension
