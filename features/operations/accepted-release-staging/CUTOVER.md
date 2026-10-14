# Same-S4a Library release cutover — completed

2026-10-13 [receipt](CUTOVER-RECEIPT.json). **Cutover and user LaunchAgent supervision PASS** for accepted44470392. No product code, migration, PostgreSQL, tunnel, VM or OS permission changes; no owner/provider check was executed.

Current/staged env fields and asset bytes were compared before cutover; protected values matched and original Documents.env remained unchanged. Verified detached90393/90394 listeners/cwds, zero active tasks/checks/preparations/unresolved cleanup. Stopped web first, immediately rechecked all four counters at0, then stopped only owned API. Installed staged private plists and bootstrapped API before web, awaiting actual health/listener identity rather than launchctl status alone.

API/web now run as `ru.cloudmanus.api` / `ru.cloudmanus.web` in gui/501 from:

`~/Library/Application Support/cloudru-manus/releases/44470392a6f0e78f3b804037525e0a63d8525e1a`

Configuration source is **`~/Library/Application Support/cloudru-manus/config/s4a.env`**, with Library-local runtime asset/CA and no Documents-resolving launch-path symlinks. Logs remain private under `~/Library/Logs/cloudru-manus/`. API initially5921; one explicitly authorized controlled SIGTERM at a fresh zero-work preflight caused KeepAlive to restart it as7581 and restore health in approximately1.2seconds. Web6164. Real browser login passed; later readbacks verify job PID=listener PID, releasecwd and HTTP200 for both services. Consult current receipt/launchctl for future PIDs, not stale numbers in this text.

This proves the controlled user-session startup/respawn tested here, not power-loss or reboot readiness. PostgreSQL remains on its existing manual control and was not restarted; existing E2B tunnel job is unchanged. Root's earlier Documents-based startup block remains a historical observation with unknown exact OS cause; this deployment did not change permissions to overcome it.

## Maintenance and rollback

Before PG maintenance, require zero active tasks/checks/unresolved resources, then boot out both owned jobs so KeepAlive cannot restart against stopped storage. After PG health returns, bootstrap the installed plists. No paid check is needed for service health.

Rollback only after zero-work/drain: boot out and disable these two labels, restore privately saved prior inactive plists if appropriate, and restart the previous ordinary detached commands with the preserved Documents main.env and existing staged S4a build/private logs. Verify listeners/browser. No database restore is involved in this same-schema cutover. Old inactive plist copies are in Library `staging-ops/pre-cutover.{api,web}.plist`.

## Future S4b activation must update this deployment explicitly

Edits to Documents checkout or `.env` **do not propagate** to the managed release/config. Build a new accepted S4b release under a new immutable commit path, using its exact dependency lock and reviewed artifacts. Recompare/preserve current private DB/encryption/session/control fields; intentionally update private operator asset paths/settings for Claude and Codex rather than assuming the old snapshot sees new files.

Refresh actual shared-helper digest and runtime descriptors from new build bytes; do not fake an imageDigest or retain obsolete hashes. Changed executable identity must honestly stale affected personal/preparation checks, including Claude where relevant; do not auto-run paid owner checks or seed ready. Verify the required migrations/backups only if that future accepted code needs them, then switch the two plist WorkingDirectory/ProgramArguments to the new release under the same zero-work/health/rollback sequence. Preserve this accepted release as rollback until the new one is accepted operationally.

Current S4a historical activation/supervision receipts and manifest were not rewritten by this future-ops cutover. Root owns any publication of the new operational status.
