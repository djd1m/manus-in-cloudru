# S3 main activation — 2026-10-13 Moscow

[Sanitized activation receipt](../../docs/evidence/s3-main-activation.json). Main source `7c7502f3a0f7180e594d7aa95c56d29546530707`, accepted S3 source `9dcf43057a121764335fbce69223ecc9ed66d1ca`. Root authorized activation before final docs recording so the baseline can describe actual status once.

**Activation PASS:** staged API/shared/sandbox/DB builds passed; web built into separate `.next-s3-publish`. Initial staged web build inherited an unsuitable NODE_ENV and failed prerendering before any downtime; explicit NODE_ENVproduction corrected this named environment issue. Existing live web output was not overwritten. Generated Next configuration changes were restored; no product source changes.

Preflight and post-API-drain found0active tasks; no unsettled main validation/cleanup resources. Old owned API21019 was stopped. Dedicated PostgreSQL was cleanly stopped using its existing pg-control script. A full offline cluster copy was created at:

`/Users/dpzhechkov/Library/Application Support/cloudru-manus/backups/pre-s3-20261012T214637Z`

Backup directory mode700, checksum manifest600;1731 source/destination file SHA256 values matched,76532074bytes. No PGDATA symlinks or external tablespaces were present. PostgreSQL restarted normally. **Restore was not tested.** This backup is private and contains the full cluster, including test databases; encryption/session secrets remain in the existing unchanged application environment file, not published evidence.

Migration `20261012010100_harness_preparation` applied successfully, bringing main to8finished migrations. New API started on4210; old web21063 was replaced by the staged build on3210. Explicit TLS1 and approved corporate CA were used. Existing env keys/settings were preserved; no database reset or owner-setting mutation.

Postflight: API health200, web login200 and actual browser Email field visible; owner model remains MiniMax-M2.5;0active tasks/0unsettled validations; configured observed-build asset matches current helper hash and retains null imageDigest. New processes: API85406 (tool session55794), web85554 (session96160), PG84859. Main web uses `.next-s3-publish`, allowing subsequent ordinary docs/build checks to avoid overwriting its active dist directory.

This is main activation and reachability evidence, not a new provider/sandbox test or tested disaster recovery. Scoped S3 live receipts and independent reviews remain the behavior evidence. Root owns final docs:record/manifest/hash recording and publication; none was edited or executed by this activation task.
