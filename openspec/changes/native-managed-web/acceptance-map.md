# Candidate S5b acceptance map (not yet in accepted docs snapshot)

| Scenario | Product behavior | Required evidence | Current status |
| --- | --- | --- | --- |
| S5B-N1 | Web-bound native task can be interrupted while a guest-created foreground process is live; relay revokes and sandbox is deleted | Source-grounded fixed native command; two same-task private heartbeat reads with stable token/writer and increasing sequence/guest monotonic time while executing; actual UI Interrupt within2s of second read start; terminal stability, direct GET404, zero unexpected web spend for Codex/OpenCode/Hermes. Does not prove cross-channel OS PID identity or resist same-UID spoofing. | Pending; old `/proc` observer attempt failed and was cleaned up |
| S5B-N2 | Each native runtime uses exactly two managed tools for valid research and returns cited artifacts | Own-task initialize/live list, one search+one valid fetch, actual result events/source link, model-authored report/download, terminal success, GET404 | Codex passed on ab53de3; OpenCode/Hermes pending |
| S5B-N3 | Native IDs and callbacks remain honest and globally accounted | Per-runtime event IDs when emitted; absent IDs unpaired; one search+one URL receipt per success and final account conservation | Pending |
| S5B-ERR | Invalid public-port URL fails before provider reservation | Actual Codex native invalid_arguments/zero charge; keyless Hermes native fake-host error; local maintained-server/API/DB matrix. Live OpenCode error and model recovery unproved | Scoped evidence, not all-runtime live error proof |
| S5B-AUDIT | Private first-completed-handshake witness is bound to each task | Operator captures server-owned original while task executes, copies same bytes to distinct audit artifact, confirms browser download bytes | Codex passed; OpenCode/Hermes pending |

Original combined invalid→paid sequence is superseded by the dated requirement/ADR/plan amendment after the actual Codex error-only task. No `docs:record` occurs until pending native scenarios pass and independent review resolves coverage.

Current retained QA:14tasks/5checks/4completed receipts/spend2/2; two search+two fetched-URL units remain under caps4/4. Five reviewed tasks remain, cumulative user ceiling12. Prior failed N1 attempts stay failed.
