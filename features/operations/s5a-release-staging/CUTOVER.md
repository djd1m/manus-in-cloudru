# S5a main activation — PASS

On2026-10-15 this Mac activated published immutable Library release `54c314153aad95b701f4da16190f285ffebb88cc`. [Receipt](CUTOVER-RECEIPT.json). Reviewed script hashes matched staging evidence before execution. No provider, E2B or model call occurred during activation.

Owned main LaunchAgents now run API PID66600 on127.0.0.1:4210 and web PID66624 on127.0.0.1:3210 from the new release, with authoritative private `Library/config/s5a-54c314.env`. Actual browser login page rendered Email/password fields with HTTP200; no owner login was attempted. A later20-second readback returned HTTP200 with unchanged job PIDs. Both actual runtime descriptors loaded. Compiled read-only capability projection is available for Claude and explicitly unavailable for Codex; this is not a personal-readiness or paid-provider check.

## Backup and database

Fresh all-schema/main/QA/test quiescence was verified. Web stopped first, counters rechecked, then API stopped with job-absence/PID-exit barriers. QA/test listeners were absent. The exact known terminal lifecycle-v1/no-SID row was preserved as an explicit exception.

Dedicated PG17 was clean-fast-stopped using the approved control script. Complete private backup: `Library/Application Support/cloudru-manus/backups/pre-s5a-20261015T010403Z`. Source-before/copy/source-after manifests matched2773 entries and94671541bytes, including modes/symlink metadata; no external links were present. Directory700/manifest600, postmaster PID absent and PG remained stopped during copy. PostgreSQL restarted, actual SQL health passed; current PG PID66555. This is a verified cold copy, **not a tested restore**.

Only additive migration `202610150001_web_capability` was applied, bringing main9→10. It adds the two reviewed accounting tables/indexes. Protected FM ciphertext/model, runtime settings/preferences and legacy row compared unchanged in memory; no key/secret hash was logged and no readiness seeded. Postflight active/pending/preparation/unresolved counters were0.

## Provider allocation and retention

Main stable account `tinyfish-main`, policy`s5a-main-v1`, enabled100search/100URL is the deliberate production allocation. Main request receipts remain0, so activation consumed no units. The separate QA ledger still contains2receipts/1search/1URL; no reset, deletion or refund occurred. This local allocation does not guarantee provider billing/free allowance. The private host key remains outside Documents/guest/argv/logs.

Old f297958 release/config and actual pre-S5 plists remain preserved under the staging-ops directory. No automatic DB restore or rollback occurred. After new web-bound user histories/usage exist, old-code rollback may have interpretation limits; do not overwrite new writes or erase accounting. Future PG maintenance must boot out owned jobs after fresh quiescence so KeepAlive cannot restart against stopped storage. User-session LaunchAgents and manually controlled PG do not establish reboot readiness.

The accepted trusted-operator-E2B/local-pilot SDK retention qualification remains: no numeric8MiB RSS or hostile-endpoint guarantee. No VM/SG/tunnel/OS-permission change or new service was introduced. No commit was made by this operational task.

After the anonymous browser smoke, a final read-only owner metadata check still showed M2.5, no FM-settings update since cutover, Claude enabled/version1 without a personal check, Claude preference/version1, unchanged task count, pending checks0 and main web receipts0. Exact encrypted-byte/settings/preference equality was checked in memory during cutover after new web startup; the later readback is explicitly metadata-only. QA spent1/1 retention is included in the final receipt. Global delivery/spec/hash files were not edited by this operator.
