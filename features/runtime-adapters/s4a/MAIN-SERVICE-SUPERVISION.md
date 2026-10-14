# Main service supervision — historical attempt and later accepted cutover

2026-10-13 [receipt](../../../docs/evidence/main-service-supervision.json). **Historical attempt BLOCKED:** LaunchAgent supervision was not active then; working fallback API/web were restored. This status was subsequently superseded by the Library release cutover below. No application/env/PG/tunnel changes. Prior disappearance of S3 listeners still has unknown cause; it is not attributed to agent-turn or exec-session lifetime.

Owned user jobs `ru.cloudmanus.api` and `ru.cloudmanus.web` were staged at `~/Library/LaunchAgents/`, plist mode600 and lintPASS. They use `/opt/homebrew/bin/node`, maincwd, `--env-file` pointing to the existing main.env, explicit TLS1/corporate CA/PATH/production mode and localhost ports4210/3210. No keys are in plists. Web selects `.next-s4a-publish`. RunAtLoad/KeepAlive, throttle10s, private log directory700 and files600 were configured.

Preflight had zero active tasks/pending checks/unsettled preparations. Existing owned PIDs/cwds/listeners were verified and stopped. Launchctl bootstrap returned success and reported new jobs running (65139/65141), but neither listener appeared and logs stayed empty. A one-second stack sample of the owned API process showed `node::Dotenv::ParsePath → uv_fs_open → __open`, before app startup. This establishes a blocked env-file open, not its cause. A Documents/TCC permission boundary is plausible but not proven; no permission bypass, key copy or unsupported attribution was attempted.

Both new jobs were booted out and disabled to prevent repeated unattended attempts. Fallback main processes were started with the same compiled app/env/TLS settings: API66763 (exec session1010), web66785 (session20827). HTTP/API and real browser login passed; later readback is recorded separately. These fallback processes are **not** LaunchAgent-supervised. PG still depends on its documented manual control, so neither current state nor a future user LaunchAgent alone proves reboot readiness.

## Future operation, only after filesystem access/startup is resolved

To prevent respawn before authorized PG maintenance, verify no active tasks/checks and then:

```sh
launchctl bootout gui/501/ru.cloudmanus.api
launchctl bootout gui/501/ru.cloudmanus.web
```

At that historical attempt these jobs were unloaded/disabled; do not mistake a not-found bootout for a stopped fallback process. Fallback PIDs must be verified by current listener/cwd before stopping. Never kill by stale PID alone.

After PG is healthy and access to the existing env/application files is resolved, stop only verified fallback listeners, then:

```sh
launchctl enable gui/501/ru.cloudmanus.api
launchctl enable gui/501/ru.cloudmanus.web
launchctl bootstrap gui/501 /Users/dpzhechkov/Library/LaunchAgents/ru.cloudmanus.api.plist
launchctl bootstrap gui/501 /Users/dpzhechkov/Library/LaunchAgents/ru.cloudmanus.web.plist
```

Verify job PIDs equal actual listeners, APIhealth200 and real browser login; obtain a later second readback before marking supervised. Launchctl's running state alone was insufficient in this attempt. Preserve private logs, avoid copying provider/control keys into jobs, and do not run automatic paid personal checks. Existing E2B tunnel LaunchAgent and PG configuration remain outside these two jobs.

## Later root-started ordinary detached sessions

Root subsequently replaced the fallback processes with ordinary detached OS sessions. [Separate readback receipt](../../../docs/evidence/main-service-detached-start.json) references the private operator metadata at `~/Library/Application Support/cloudru-manus/detached-services.json`; the file records startup00:35:45UTC on2026-10-13. API90393 and web90394 have PPID1 and PGID equal to their own PID, matching the actual listeners4210/3210. Private logs are `~/Library/Logs/cloudru-manus/api.detached.log` and `web.detached.log`.

The effective health route is **`/api/health`**: app.ts registers `/health` inside the `/api` prefix. Its HTTP200 and real browser login passed on the detached services, with a later second listener/PID/health readback. Unprefixed `/health` returns404; that result alone is not an API outage.

These are ordinary detached processes, not restarted LaunchAgents, a KeepAlive guarantee or automatic reboot recovery. Failed/disabled launchd jobs and their original failure receipt remain unchanged. PG still uses manual control; no automatic personal/provider check was run. This follow-up only read status/metadata and added evidence; it did not mutate services, environment, application code or private operator metadata.

## Superseding accepted Library release cutover

The later [cutover](../../operations/accepted-release-staging/CUTOVER.md) and [exact receipt](../../operations/accepted-release-staging/CUTOVER-RECEIPT.json) establish accepted S4a release44470392 under the API/web user LaunchAgents, using Library-local release/config paths. Job/listener/cwd/health and browser login were checked, and one controlled API termination demonstrated KeepAlive respawn. The original Documents-path failure and detached-session receipts remain historical, not current startup instructions. Do not run the earlier fallback/unloaded-job procedures as though they described the current release. PostgreSQL and tunnel controls remain unchanged; reboot readiness is not claimed. Documents S4b source integration does not update this running release.
