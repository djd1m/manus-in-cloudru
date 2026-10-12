# Existing configuration seam

API config parses TASK_TIMEOUT_MS with one shared DEFAULT_TASK_TIMEOUT_MS. Existing SandboxConfig carries the resolved taskTimeoutMs. Existing manager passes this value to sandbox factory and CLI command and into generateClaudeMd. Remove task-runtime plan arguments and per-tier timeouts; keep unrelated legacy auth schema intact. Keep current explicit lifecycle/cleanup/failure rules. Updating a config file is not hot reconfiguration of an already-running SDK request.

Single budget means maximum configured durations are aligned, not a promised full hour of model work: sandbox startup/setup and artifact collection consume wall time. Document this bound honestly; do not add runtime extension/retry/queue systems in this fix.
