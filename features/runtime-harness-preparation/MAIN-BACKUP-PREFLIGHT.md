# Main activation: read-only preflight and proposed backup

2026-10-13 [read-only receipt](../../docs/evidence/s3-main-readonly-preflight.json), [QA closure](../../docs/evidence/s3-qa-closure.json). Main active tasks0; owner model remains MiniMax-M2.5. Seven completed migrations, latest harness_sources; S3 migration not applied. API4210 PID21019, web3210 PID21063, PostgreSQL55433 PID12177 were left running and unchanged.

PG17.10 data directory: `/Users/dpzhechkov/Library/Application Support/cloudru-manus/postgres`. Approximately73MiB allocated (74692KiB),1731 files, no root/nested symlinks and no external tablespaces. Main database logical size8591027bytes; the physical directory includes the full cluster and test databases. No credentials/ciphertexts/sessions dumped. No backup or main/PG stop performed.

## Proposed short offline physical backup, only after root docs recording

1. Recheck active tasks and all owned validation/cleanup records immediately before the maintenance window. Stop/drain only the owned main API after root authorizes activation, preventing new work while PostgreSQL is offline; preserve other service ownership. Recheck no test/QA process is using this cluster.
2. Create a timestamped directory under `~/Library/Application Support/cloudru-manus/backups/` with umask077 and mode700, outside the repository. Record only nonsecret service/version/time metadata. Do not place a full cluster in tracked evidence or a world-readable temp path.
3. Use the existing dedicated `/tmp/cloudru-manus-local-pg/pg-control.sh stop` (pg_ctl fast shutdown). Wait for clean stopped status; do not copy a running PGDATA. Copy the entire PGDATA recursively preserving modes into the private backup directory; no external tablespace/WAL link follow-up is needed for the observed layout, but recheck it at execution.
4. Verify copied file count/size and checksum manifest while offline, retain matching PG17.10 binaries/config reference, then restart with the same dedicated control script. A complete clean-stopped cluster copy is a physical recovery artifact; no claim of tested restore until a separate isolated restore is actually performed.
5. Root may then apply reviewed migrations and activate staged services under the accepted delivery plan. If migration/activation fails, stop writers before any restore; do not overwrite a running cluster or roll back newly accepted user writes silently.

This is a proposed sequence, not an executed action. No main task rows, owner settings, database migration or PostgreSQL lifecycle was changed by the preflight.
