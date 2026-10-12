# Tasks

- [x] Implement AC-601 strict operator config/default.
- [x] Implement AC-602 shared propagation and AC-603 tariff removal.
- [x] Test AC-604 failures/cleanup and record safe activation boundary.
- [x] Record final assigned tests, independent non-FM SDK boundary outcome and six-feature docs snapshots.
- [x] Root separately recorded the first research task's failure at its old 600,000 ms stream deadline and saved two partial files privately; no task status was rewritten or rescue claimed.
- [x] Root safely activated the compiled API for future tasks after confirming zero active user tasks; [activation receipt](../../../docs/evidence/task-timeout-activation.json) records resolved 3,600,000 ms and health 200.

The independently reviewed source was not activated for the old task. The root later built shared, sandbox and API, confirmed zero active user tasks, stopped only the prior API process and started the new compiled API; [activation evidence](../../../docs/evidence/task-timeout-activation.json) records resolved `TASK_TIMEOUT_MS=3600000`, live/private health 200 and no replay of the failed research task. The separate [finished SDK boundary receipt](../../../docs/evidence/task-timeout-live-boundary.json) shows a non-FM 610-second command exited 0 with matched marker and cleanup PASS at a 3,600,000 ms TTL/command budget. It does not prove a new full research task. FM/DNS-only egress and draft external MCP access are outside this timeout fix.
