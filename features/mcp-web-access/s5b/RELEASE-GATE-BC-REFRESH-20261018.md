# Gate B/C release preparation refresh

2026-10-18, independent planner/reviewer. **GO for versioned operational-package preparation only. Publication, Library stage, cutover and release readiness remain NO-GO.** Local Git/file inspection and docs:check only; no DB/network/private-env read, product edit, publication, staging, signal, service/provider/task operation. dz recall consulted.

## Exact integration state

Root main aefb7848c247a3d53d860d155c3a62c8992ec16f. Clean integration worktree `/tmp/cloudru-manus-s5b-release-integration-prep` HEAD **ebccc7527a6bc5750dcbb17d8c16462d505d19d1**, tree **b2f96994f77115d0597942ba14305a3653a99c40**. Independent `git diff --exit-code` against Autopilot MR14 **7a5687be412f64070dbfe68889ed82a5e9dd7915** passes for apps/packages/scripts/e2e/e2b-template/package.json/package-lock.json/playwright.mcp.config.ts. This verifies integration identity, not final runtime acceptance or a tested integrated release.

The same product census against recorded active5d838156 contains54paths; the older plan's47paths/MR13ab53de3/mainc672992 are historical. Recompute exact blob/mode/path census for the final commit rather than retaining those old identities. Integration diff from active5d838156 is empty for packages/db/prisma, package.json, package-lock.json and scripts/docs-drift.mjs: current plan is code/config-only, with no migration or dependency substitution. Any later delta reopens that conclusion.

| Integration file | SHA256 |
|---|---|
| package.json |b7ff96645952c39052e16b731b62c5d9a25a0910a4c1af730f9ba9ce9a78dba7|
| package-lock.json |44399c5c8bc4350826b7245c96eb2caeefcaa2dacacf40db05cb530cdd2256b3|
| scripts/docs-drift.mjs |5a22f2a62c4efa0d2935474794bb0d32bcd258f3f704c776473deceded242b83|
| feature-manifest.json |83b04def7631e9220ec8af1853f9aebdf9a2fb09b0f82af1224499c2eb695a84|
| canonical acceptance-map.md |a77ca21d1d01b7c0bbcc087568962afb2bb63ec5ee0eec746d26d70f1fdd1e03|
| prior release plan |eab46ad10fa861545830f3f0920d2328e8cc380438b59097512c8cfd5199cbe5|

Recorded active release remains5d838156ba617a7041f145603415e554a9a3250b/tree d36d4583e7c4a7913ac136ec5fdbf0c8cc6ea141, authoritative s4d-5d838156.env, API4210/UI3210. This review did not freshly probe main. Old recorded PIDs are never signal authority.

## Gate B/C remaining work

Product integration identity passes at this checkpoint. Evidence integration remains provisional while R8 QA is unresolved and new notes arrive. Freeze a later source/docs checkpoint only after independent actual native acceptance and final ledger/accounting; keep every failed/unknown attempt and accepted full21 archive history.

Independently ran `npm run docs:check` in integration: exit1, expected changed-since-verification errors across affected features. Canonical acceptance map still describes S5b as future. This is not a tooling failure to bypass. Root must reconcile canonical feature registration, unique AC IDs and affected existing runtime/web docs against actual accepted evidence, then run required integrated verification in isolated synthetic credentials/DB schemas. Preserve exact package-script coverage, dedicated DB/runtime browser suites and protocol/audit tests; no docs runner may touch main or retained live QA credentials. Only successful tests permit docs:record, followed by docs:check on the frozen measured tree. No docs:record was run here.

## Minimal operational packages to prepare

Prepare distinct GO-false **stage**, **cutover**, and conditional **rollback/recovery** packages with explicit immutable input hashes, one-use receipts and negative/dry-run tests. Reuse reviewed patterns from the prior release plan; do not execute S4d/S5a scripts unchanged. All final input hashes stay unresolved until final publication and acceptance close.

Stage must bind final published commit/tree, accepted compiled/helper/web-MCP hashes, exact qualified Hermes descriptor, recorded old release/config/plists and approved infrastructure identity. Export into a new private Library release and versioned config; refuse collisions. Rebuild main UI for4210/WS4210 in a distinct main dist, never reuse QA4234 or the new r8 QA artifact. Verify full source/dependency/build/NFT/symlink identities and plist syntax. Preserve encryption/session/DB/provider material through secret-safe comparison, not dumps/hashes; keep tinyfish-main policy and existing spent ledger. Stage must not install plists, connect DB, migrate or bootstrap services.

Cutover must consume an independently accepted actual stage receipt and fresh live PID/start-time/cwd/config/listener identity. Read-only inventory must protect main plus every actually used QA schema/ledger and include the current retained baseline, not historical fixed table counts. Require schema/migration equality, no active/reconcilable work/open receipts, all owned QA/test workers stopped, no competing doc/test jobs. Startup reconciliation/policy sync can mutate state: compare protected rows before and after. Preserve PostgreSQL; no migration or cold filesystem copy follows from this code-only plan. Stop web then API with absence barriers; start new API, verify conservation, then new web with an exposure latch and bounded health/browser checks. No paid acceptance smoke is implicit.

Rollback before new web exposure is conditional on unchanged migrations/protected data and zero work, using exact retained old release/config/plists and owned-process barriers. New web bootstrap or new user writes disables automatic rollback: old strict native snapshot schemas cannot consume new web fields despite identical SQL schema. Prefer separately reviewed forward recovery; never restore DB backup, refund ledgers or erase newer history automatically. Update CURRENT-RELEASE only after actual successful cutover verification.

## GitLab/CI publication concerns

Local origin is the corporate GitLab SSH repository; integration branch is manus/s5b-release-integration-prep while root is main. Remote destination/protection/current SHA were not queried here. Neither .gitlab-ci.yml nor .github/workflows exists in this integration checkout. That does not prove GitLab has no externally configured pipeline; it means no repository-defined CI gate can be inferred. Before publication inspect actual project CI configuration, protected refs, permissions and pipeline status through authorized read-only access, choose the intended exact destination and preserve review provenance. A successful push alone is not passing CI, and local tests are not a remote pipeline receipt.

Do not publish this provisional checkpoint as accepted. Final publication needs reviewed source/docs/evidence, successful canonical checks, secret-safe Git diff, exact commit/tree and a remote SHA readback. CI configuration/product conflict changes must follow the authorized implementation route rather than ad hoc release-script edits. Root owns evidence/docs/publication coordination; Autopilot owns any required product changes; independent reviewer owns final source/stage/cutover decisions. No current readiness claim is made by this preparation note.
