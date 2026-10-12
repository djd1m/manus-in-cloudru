# ADDED Requirements

## Requirement: AC-501 — Fixed sandbox paths
The sandbox manager SHALL prepare only `/workspace` and `/artifacts` in the newly created task sandbox, retaining the non-root agent, existing CLI, parser, collector and output paths.

### Scenario: Already writable
- GIVEN both fixed paths are real writable directories
- WHEN a task starts
- THEN no privileged repair runs before the normal agent command.

## Requirement: AC-502 — Bounded compatibility repair
If either fixed path is absent or unwritable, the sandbox manager SHALL use noninteractive `sudo install -d` with the current UID/GID and mode `0700` only for these two paths, then recheck both. The E2B SDK's nonzero command exception SHALL be normalized to the existing result contract without masking unrelated transport errors.

### Scenario: Existing root-owned paths
- GIVEN non-symlink fixed paths that fail the non-root write check
- WHEN preparation runs
- THEN the single bounded repair and recheck complete before file writes or CLI execution.

## Requirement: AC-503 — Safe failure and cleanup
Symlink paths, denied privilege escalation or failed rechecks SHALL fail before prompt/file/CLI execution and destroy only the created task sandbox; preparation commands and logs SHALL contain no FM or management credential.

### Scenario: Repair denied
- GIVEN a real fixed path remains unwritable and noninteractive sudo is denied
- WHEN preparation runs
- THEN the task fails with a safe error, writes no prompt and the created sandbox is killed.

Live acceptance additionally requires an observed FM-backed task; directory repair alone does not satisfy it.
