# S4c Library staging and cutover — draft

Read-only planning on this Mac, 2026-10-15. No services stopped, database queried/changed, secrets printed, or provider/E2B/model calls made. Execute only after root's integrated tests/docs record and published-head binding; this document is not an activation receipt.

## Observed baseline and exact asset provenance

Installed `ru.cloudmanus.api` and `.web` plists currently reference immutable Library release `54c314153aad95b701f4da16190f285ffebb88cc` and `Library/Application Support/cloudru-manus/config/s5a-54c314.env`; API uses node dist/index.js, web uses Next start on127.0.0.1:3210. These are inspected plist facts, not fresh process/health proof. Reuse existing jobs and main4210/3210 ports; do not touch the separate E2B tunnel job.

Existing S5a staging/cutover receipts and `/tmp/manus-s5a-cold-cutover.mjs` supply ownership/listener/PID barriers and protected-state checks. Do not rerun that script: its migration9→10, zero-receipt and cold-backup assumptions are obsolete for this release. S4c has no Prisma schema/migration delta against54c314. Main HEAD at inspection is92818e1; source helper matches accepted candidateebd3986. Final published release SHA must be filled from root's completed integration, never assumed equal to either candidate.

New shared helper SHA256: `e2f8407add11ca7b77c37346f1e2cc63c969a44e588f77a6d097177f6a9ba615`. Verified against main source and attempt6 receipt/actual referenced QA descriptor `/tmp/manus-s4c-qa-setup/assets/opencode.json`. [Live receipt](../../../docs/evidence/s4c-live-full-attempt6.json) remains original FAIL; separate criterion reconciliation and cancellation evidence complete scoped acceptance, not a rewritten receipt.

| Runtime | Template / build | CLI |
|---|---|---|
| Claude | vl6tbwio7zfyeksnlm7o / ac94a5e3-ba21-44c5-a8c5-3a7795a58eda | 2.1.296 |
| Codex | l5mrgp74c7ezpkwtd1g9 / b9f3b122-fdce-435e-b6cf-b905ac30af23 | 0.162.1 |
| OpenCode | dh2mglhusjqfaestfibe / b4af1996-a5ed-4efa-98a5-1989428d6433 | 1.18.35 |

All use existing observed-build identity, profileSchemaVersion1, launcher `e86cdb82058c69052589f39473de05af06b0e853cf3c6cedb1880d6c4206babb`, configurator `c5df83e768f5e22b3685f8ceeef13af649ea05ff88fda5f8abf92ead7310640c`, imageDigest null. Claude/Codex values were read from existing S5a Library descriptors; OpenCode values from the actual attempt6 descriptor. No new image observation/attestation claim. Give each new main descriptor an honest new operator revision and shared helper hash; preserve immutable selector/build/CLI facts. Compare release source/dist helper bytes before staging acceptance.

## Stage without downtime

1. Export the final published accepted tree into a new full-SHA Library releases directory. Reuse exact-lock install/generate/build ordering from S5a; build web for existing main API/WS origins. No build against main database or main service execution. Verify tracked blobs, generated assets/MCP bundle and source/dist helper equality; no dangling links to Documents or temporary checkouts.
2. Create new private config and three descriptor files under existing Library/config (private directory700, config600). Derive from authoritative S5a config in process. Only intentional changes: release-specific descriptor paths/revisions, including OpenCode. Preserve DB URL/schema, encryption/session secrets, endpoints, timeout, provider key file/account/policy/caps and all other existing authoritative fields. Never log secret values/hashes. No key reimport or copying into guests.
3. Explicitly carry authoritative approved ordinary-task FM+DNS egress into the new config: current intended37.44.197.215/32 plus8.8.8.8/32, deny-all/publicfalse. Compare actual loaded compiled config, not defaults or ambient `.env`; the QA partial-env failure must not recur. Preserve separate npm bootstrap policy. No SG/image/tunnel/TLS policy change.
4. Prepare new API/web plists in a new staging-ops directory and preserve actual installed old plists/config/release. Verify launch paths and production Next output. Do not install/bootstrap yet. Record source/asset/config nonsecret equality and local build receipts.

## Later bounded cutover

Freshly verify owned launch labels/PIDs/listeners/cwds, main database identity and expected10 completed migrations. Check no active task, pending personal check, unsettled preparation or unresolved cleanup. Preserve the exact documented terminal lifecycle-v1/no-SID exception only; do not create a general exemption. Refuse while user work exists; never cancel owner work merely to deploy.

Capture protected DB state in memory before switching: FM ciphertext/model/generations, runtime settings and preferences/defaults, harness/source/validation identities, historical tasks and legacy exception; web account policy plus all retained receipt identities/status/debits. Compare equality without exporting secrets. Use current ledger values, not historical0 or QA1/1 constants. Preserve account `tinyfish-main` and policy `s5a-main-v1`; no allocation reset, refund, deletion or cap replenishment.

Stop web first, recheck quiescence, then boot out API with job-absence and PID-exit barriers so KeepAlive cannot restart old code. PostgreSQL stays running: no migration, db push/reset, cold-copy operation or new backup/restore claim is required for this code/config-only switch. Reuse existing verified backup as historical evidence only.

Install prepared plists; start API first. Require health, expected release/config/PID/listener and successful three-descriptor load. Verify compiled readiness/eligibility identity rules naturally invalidate old checks when helper/operator identity differs; do not update check rows or seed readiness. OpenCode remains disabled/unchecked unless a genuine existing owner setting already says otherwise; no enable/default mutation. Claude web configuration remains available; Codex/OpenCode web remain unavailable. No paid connectivity check.

Start web only after API checks; verify anonymous login page, expected listener/cwd/config and a later stable-health readback. Recompare protected state and ledger, migrations and unresolved counters. Record any legitimate lazy default-row creation separately if an authenticated read was explicitly exercised; prefer anonymous smoke to avoid such writes. No owner login required. Mark activation only after all actual checks pass.

## Rollback and acceptance

Before opening web/new writes, startup failure permits stopping new jobs and restoring preserved S5a plists/config/release, with the same PID barriers and health checks. No DB restore or ledger rewrite. Old descriptors stay paired with old helper. After new OpenCode tasks/checks or other new writes, do not automatically roll back: S5a may not understand new snapshot/runtime histories. Root assesses compatibility while preserving every write and debit.

Acceptance receipt must name final published SHA/tree, helper and three descriptors, authoritative config path, jobs/PIDs/listeners, migration equality, protected-state/ledger equality booleans, zero unresolved work and anonymous browser/second health results. Preserve readiness staleness honestly; neither configuration loading nor activation certifies a fresh owner's paid runtime check. No new provider calls, model admissions, VM/image changes or universal reboot-readiness claim.
