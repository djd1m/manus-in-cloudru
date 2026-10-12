# Requirements

- AC-601: TASK_TIMEOUT_MS is one operator-only setting defaulting to3600000ms, validated as a whole positive decimal integer within an explicit documented SDK-compatible bound. Use1min–24h as implementation bound; no zero/infinite timeout or silent parseInt truncation.
- AC-602: The same configured budget drives E2B Sandbox.create timeoutMs, the CLI commands.run timeoutMs and generated CLAUDE.md duration for each new task; no hidden10-minute fallback remains.
- AC-603: Remove PlanTier/PLAN_LIMITS decisions from task-route→executeTask→SandboxManager→generateClaudeMd execution; no payment tier, future per-client quota or billing subsystem is added. Legacy stored auth plan is outside this fix and must not influence timeout.
- AC-604: Preserve failure/cancellation/cleanup behavior, report limits honestly and apply changes only to new executions after a safe API restart. Do not restart, interrupt, rewrite task state or claim retroactive extension of the already-running user task.

A sandbox TTL and an already-open command stream deadline are separate controls. Increasing TTL cannot retroactively reset the600000ms request deadline; existing finally cleanup may still kill the guest after that deadline. Network policy is separate: FM/DNS-only egress does not provide general web research.
