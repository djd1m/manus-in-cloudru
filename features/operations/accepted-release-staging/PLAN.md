# Accepted S4a release outside Documents — staged option

2026-10-13. [Staging receipt](STAGING-RECEIPT.json). Root requested reversible staging and diagnosis only; **no main cutover, PG/tunnel/VM change, migration, owner check/model/key mutation or OS permission change occurred**. Current detached main90393/90394 remained on4210/3210 throughout.

## Concrete staged result

Accepted commit `44470392a6f0e78f3b804037525e0a63d8525e1a` was exported with git archive into:

`/Users/dpzhechkov/Library/Application Support/cloudru-manus/releases/44470392a6f0e78f3b804037525e0a63d8525e1a`

Release parent/private root mode700. Independent lock-based npm ci completed with scripts disabled/TLS1/corporate CA. Prisma generation and DB/shared/sandbox/API/web builds passed; web uses `.next-s4a-publish`, production environment and existing4210 WS/API routes. All891 tracked blobs match the accepted Git tree after restoring generated Next source adjustments. No new product code or dependency versions.41 symlinks, including workspace dependencies and release.env, were audited: none resolve into Documents or dangle.

One private configuration snapshot was created under `~/Library/Application Support/cloudru-manus/config/` (directory700, files600): `s4a.env`, byte-identical observed runtime asset, byte-identical corporate CA. Only operator file references were redirected outside Documents and TLS verification made explicit. Existing main.env is unchanged; protected DB/encryption/session/E2B fields are preserved, checked in memory without recording values or secret hashes. Release `.env` points to the Library config. No real FM user key was read or copied from an external credential source.

One temporary, no-port LaunchAgent ran Node with that external env file and successfully read compiled app/module/build files, asset and CA; it emitted only booleans, then was unloaded and its temporary plist removed. This shows the previous env-file-open block did not occur for these staged paths. It does **not** identify the original OS root cause, prove full application startup under launchd or establish reboot readiness.

Candidate service plists are linted and staged, **not installed over existing service jobs**, at:

- `~/Library/Application Support/cloudru-manus/staging-ops/ru.cloudmanus.api.plist`
- `~/Library/Application Support/cloudru-manus/staging-ops/ru.cloudmanus.web.plist`

Both use `/opt/homebrew/bin/node`, releasecwd, private Library env/CA, existing localhost ports, KeepAlive and10s throttle, and existing private log files outside Documents. No credential values in plist/argv. Runtime launch does not require the source checkout, though historic text/docs may still reference it.

Disk cost is approximately925MiB including build/development dependencies. This is one ordinary versioned deployment copy, not a new platform/service. It is useful if root wants launchd without granting Documents access. Pruning dev dependencies is optional later verification, not required for this staged cutover and not performed speculatively.

## Proposed exact cutover — root decision, not executed

1. Immediately before activation, revalidate API/web listeners, PIDs/cwds and zero active tasks/personal checks/preparation or task cleanup. Recompare protected config bytes in memory with current main.env: this is a snapshot and later env edits do not propagate automatically. Verify helper/asset and accepted code identity again; do not overwrite a changed config silently.
2. PG55433 and existing E2B tunnel must already be healthy; no migration or PG stop is needed for deploying the same accepted S4a code. Pause new work/drain only verified current API, then stop only verified current detached API/web (currently90393/90394). If ownership/PIDs changed, stop and resolve identity instead of killing stale numbers.
3. Preserve existing inactive plist files privately for rollback, install the two reviewed candidates to `~/Library/LaunchAgents/` with mode600. Enable the owned labels and bootstrap **API first**, waiting boundedly for actual listener and `/api/health`200, then web and real browser login:

```sh
launchctl enable gui/501/ru.cloudmanus.api
launchctl bootstrap gui/501 /Users/dpzhechkov/Library/LaunchAgents/ru.cloudmanus.api.plist
launchctl enable gui/501/ru.cloudmanus.web
launchctl bootstrap gui/501 /Users/dpzhechkov/Library/LaunchAgents/ru.cloudmanus.web.plist
```

4. Confirm launchctl PIDs equal actual localhost4210/3210 listener PIDs, working directory is the release, both endpoints/browser pass, no automatic personal check occurred and owner model/key remained unchanged. Obtain a later second readback. Only then mark these services supervised. Do not count launchctl running alone as health.

## Rollback and maintenance

If either staged job fails startup, boot out **only** these owned labels and disable them to prevent restart loops. Restore the saved inactive plist files if needed, then restart the prior ordinary detached commands using the still-preserved main `.env`, API dist and `.next-s4a-publish` paths with the existing private detached logs. Verify exact current listeners/health/browser; no database restore/migration reversal is involved because this cutover changes no schema. Do not assume a new exec-session process is durable—use the existing reviewed detached-session launch method.

Before any future PG maintenance, drain active tasks/checks and boot out both managed jobs to avoid KeepAlive restarting them against stopped PG. Bootstrap them only after dedicated PG control reports healthy. These remain user-session LaunchAgents; PG is still manually controlled, so machine reboot/login reliability is not established by staging or a successful ordinary cutover.

No current S4a spec/manifest/hash baseline was edited for this future option. The failed Documents-based supervision receipt remains historical and unchanged. Root can review/activate the staged result or remove only the new release/config/staging files if it declines the option; live detached services do not depend on them.
