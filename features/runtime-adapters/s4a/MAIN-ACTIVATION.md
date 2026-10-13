# S4a main activation — 2026-10-13

[Sanitized receipt](../../../docs/evidence/s4a-main-activation.json). Main `0fce09273cfcb9ff412c75a7d219c62a99cc0722` has an empty apps/packages/scripts/package/lock diff against accepted product `85776d2245a1793fbf6aefdd7a7b1a84d4241f2f`.

**Activation PASS.** Before operations, main4210/3210 already had no listeners and former process IDs were absent; this pre-existing state is recorded rather than claiming these operations stopped a running main service. Main active tasks/unsettled preparation/task cleanup were0. Owned QA4224/3224 process IDs/cwd were verified, schema counts0 and three supplement sandbox IDs404 rechecked; only those QA services were stopped.

Missing new development dependencies were installed using lock-based `npm ci --ignore-scripts --no-audit --no-fund`, with explicit TLS1/corporate CA and no active main process to disrupt. Prisma generation, DB/shared/sandbox/API builds and web `.next-s4a-publish` passed. Web used explicit NODE_ENVproduction. Existing `.next-s3-publish` was not the build target. Generated tracked Next configuration was restored; lockfile/product code unchanged.

Before migration, dedicated PG was cleanly stopped. Full private physical backup:

`/Users/dpzhechkov/Library/Application Support/cloudru-manus/backups/pre-s4a-20261013T000859Z`

Directory700, checksum manifest600;1839 source/copy file hashes matched,79267578bytes. No unexpected data symlinks. PG restarted normally, then ninth migration `202610130001_personal_runtime` applied. **No restore test** or database reset was performed.

Owner model and encrypted credential bytes were compared in memory before/after and remained unchanged; only booleans are retained. `.env` bytes also unchanged. Migration created owner Claude enabled/unchecked with no latest check and no personal validation rows. No automatic owner check or fabricated readiness was seeded; the owner must explicitly check Claude. Observed asset/helper unchanged and matched; imageDigest remains null.

New main API4210 PID57644/session55314, staged web3210 PID57678/session24225, PostgreSQL55433 PID57185. Health200, login200 and actual browser Email field visible. Postflight0active tasks,0pending personal checks,0unsettled preparation validations. Both services use explicit TLS verification and corporate CA.

This is activation/reachability/preservation evidence, not an extra provider task or tested disaster recovery. Separate accepted positive/negative live receipts establish scoped Claude behavior; other runtimes/S5 remain outside acceptance. Root owns final OpenSpec/docsrecord/hash baseline/publication; those were not changed by this operational task.
