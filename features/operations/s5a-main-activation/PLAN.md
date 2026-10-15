# S5a main activation — read-only plan, stage only after publication

Baseline main runs immutable Library S4b releasef297958 via owned user LaunchAgents; authoritative config is `Library/Application Support/cloudru-manus/config/s4b-f297958.env`. Current S5a product delta47files matches4af6 exactly; integrated docs-tool dedup/drift-check change is separate and must remain. Final deploy commit is NOT chosen until root completes new docsrecord/docscheck and publishes it. Nothing in this plan stops services, migrates main, reads/decrypts owner keys or changes provider budgets.

## Prepare accepted release and configuration

Export the exact final published commit into a NEW0700 Library/releases/<commit>; independent exact-lock `npm ci --include=dev` with TLS1/corporate CA, Prisma generation and DB/shared/sandbox/API/web builds. Use production web build with localhost4210 API/WS and separate .next-s5a-publish. Verify all tracked blobs after restoring build-generated files, lock integrity and all symlinks outside Documents; do not modify current f297958 release.

Create one new0600 versioned Library env from authoritative live s4b-f297958.env, preserving DB/encryption/session/E2B fields and model/settings in memory. Both Claude/Codex observed descriptors must use actual new helper1ee046…; exact guest MCP bundle digest is independently part of captured web binding. Keep template/build observations honest, imageDigest null; do not rewrite old task/check snapshots or seed readiness. Current main owner Claude was unchecked; helper identity changes make any previously current relevant checks/preparations stale. Capability digest alone does not reset personal FM readiness.

After explicit staging authorization, resolve approved host `~/.tinyfish/config.json` field api_key in-process into one durable Library/config private key file0600 under0700. Do not put value in env/plist/argv/log/hash or deliver it to guest. Configure TINYFISH_API_KEY_FILE (and ensure no ambient TINYFISH_API_KEY silently overrides it), WEB_ENABLED1, stable main service account ID chosen once, e.g. cloudru-manus-main-tinyfish, and versioned policy revision. Set intentional initial main allocation WEB_SEARCH_CAP100/WEB_FETCH_CAP100. Key rotation, deployment or policy revision must preserve that stable identity and accumulated main receipts; never reset or create a fresh account to evade exhaustion.

QA's separate s5a-qa-tinyfish-20261015 account retains its consumed1search/1URL in its separate QA schema. Do not delete/drop/reset that ledger or silently treat main100/100 as a refund. Shared TinyFish credential usage outside this service remains outside local sums: no billing/free-tier/no-overage guarantee. Main receives a deliberate new service allocation, not a statement about provider balance. No paid verification call is required for staging or health.

## Revised approved consistent COLD backup — no Homebrew upgrades

Root superseded the earlier logical-dump proposal: use the previously verified PG17 clean-fast-stop physical copy procedure. No compatible client install or shared dependency upgrade is required. This is future execution only after published release + explicit root GO; neither prepared script has been executed.

Reviewable scripts:
- `/tmp/manus-s5a-cold-quiescence.mjs`: READ-ONLY, checks owned main and test databases and every applicable schema, active client transactions, task/personal/preparation/cleanup state; writes a private timestamped proof. Only the exact known terminal main lifecycle-v1/no-SID row is excepted, unchanged. Stale fixture rows are reported, never automatically deleted or reclassified.
- `/tmp/manus-s5a-cold-backup.py`: requires `S5A_COLD_BACKUP_GO=1`, exact `--published-commit`, and a passing proof no older than30s. It refuses while either main LaunchAgent remains loaded, any main/QA/test port listens, or an owned docsrecord/Vitest/Playwright process remains. It verifies PG17/current PGDATA and running dedicated PG before stopping anything.

After every owned main/QA service is safely stopped and test workers are gone, generate the fresh quiescence proof. The guarded helper calls `/tmp/cloudru-manus-local-pg/pg-control.sh stop` (actual script uses `pg_ctl stop -m fast`), requires status3 and absence of postmaster.pid, then copies COMPLETE PGDATA to a NEW `Library/Application Support/cloudru-manus/backups/pre-s5a-<UTC>/pgdata` under0700. `copytree(symlinks=True, copy2)` preserves modes and symlinks; byte/mode/type/link-target manifests must match source-before, copy and source-after. Reject external tablespace/WAL symlinks before stopping rather than claim an incomplete backup. Require PG still stopped throughout copy. Private0600 SHA256 manifest and receipt describe exact evidence; no tested-restore claim.

The helper restarts dedicated PG in finally when it stopped it and records start/status outcome; caller must then confirm actual SQL health. No database restore is ever automatic. On backup failure do not migrate; after PG health restore old app availability using preserved jobs/config, or report a PG restart failure immediately. Physical backup covers the entire dedicated cluster, including QA consumed ledgers, not just main; no schema/ledger deletion/reset occurs.

The additive S5a migration creates exactly two tables and indexes/constraints (migration10). Apply it only after verified backup and PG restart/SQL health, from the new accepted Library release. Do not change maincrypto or owner settings.

## Fresh drain, migration and cutover

Verify live launchctl job PIDs, listener PIDs and expected current Library cwd/config. Require0active tasks,0pending personal checks,0active preparations and0current unresolved cleanup. Explicitly report/preserve known terminal lifecycle-v1/no-SID row ef04c6d1… as a historical exception; do not relabel it or ignore a new unresolved ID. Preserve old actual plists/config/release privately.

Stop WEB first, wait job absence AND old PID exit (known launchd removal barrier); recheck zero work. If new work appears, restore old web/postpone, do not kill a user's task. Stop API, wait the same barrier. Verify and stop only owned QA API/web processes with exact PID/cwd/port checks; wait for old PID exit, never kill unrelated processes. Require all owned test/doc workers finished, then generate fresh all-schema proof, execute the reviewed cold-backup helper, and verify PG restart plus SQL health. Only then run exact published Prisma migrate deploy against main using preserved config; require migration10 applied and only expected table/index changes. If migration fails, preserve diagnostics and inspect partial state; no automatic DROP/DB restore.

Install reviewed staged plists under the same owned labels, localhostports/log privacy/TLS settings; bootstrap API first with bounded health wait, then web/browser login. Require PID=listener identity and new release/config path, both actual descriptors, truthful web availability/missing/exhausted reasons and no automatic paid checks. Compare protected owner FM ciphertext/model/settings/preference/legacy row before/after as booleans only, not secret hashes. Recheck work/cleanup counters and a later second health readback. Record actual activation separately from candidate tests/live evidence.

## Failure and rollback scope

Before reopening traffic, failed startup may restore old f297958 code/config/plists after job-removal barriers; leave additive tables in place rather than restoring DB automatically. After web-enabled v4 tasks/usage exist, old code may not interpret their web binding/history correctly; a schema-compatible migration does not prove behavioral rollback compatibility. Prefer forward repair or disable WEB_ENABLED after a safe zero-work boundary while preserving new code/history/accounting. Never overwrite newer user writes or erase consumed receipts with an automatic restore. Real provider failure remains charged/unknown according to policy; no automatic retry/key switch/cap raise.

SDK output policy remains explicitly trusted operator-E2B/local-pilot dependency exposure, not numeric8MiB RSS or hostile endpoint safety. No new VM, gateway, SG, ports or OS permissions. User LaunchAgents plus manually controlled PG do not establish reboot readiness. Root owns final published head, activation authorization and documentation status.

## Preparation status

No Homebrew packages/upgrades/link/PATH changes. No backup, PG stop, service stop, migration or restore executed. Scripts were syntax-checked only. Main docsrecord remains separately root-owned; stop barriers deliberately reject concurrent verification. Exact final published commit/new release paths will be supplied by root after publication, not guessed from a candidate.
