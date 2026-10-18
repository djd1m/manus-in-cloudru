# Independent exact-byte r6 admission-only source review

2026-10-18. **Scoped SOURCE/PACKAGE GO. No admission execution GO.** No blocking source defect found in the reviewed r6 delta. The narrow build-conservation repair resolves the r5 cache incompatibility while retaining the original startup/build/archive evidence. Package/product were not modified; no DB, API, provider, service startup or task operation performed in this review. Local process inspection and offline tests only. dz recall consulted.

| Artifact | Verified SHA256 |
|---|---|
| package.json |47131823dd645f00d3ad4d7a3c90fe5954247794726b01bf3117a5820492cd6f|
| GO-false binding.json |7a5526bcf4d6d6528d2468c6f9dea760419775878a18a882111baf2e4700f9fc|
| driver.cjs |d2253788f605c0d44aa352660019ca4aa97f4491dee1be2f337dea7b200605b1|
| qa-next-cache-admission.cjs |38218750da2feac98819c2e44f0bd0752bad855d5a6a19d8583455c51436b582|
| startup-binding.cjs |d8191aafb978df0b67692a4e4572cff02c8df7bd44e4b70d2c47f42d9114d840|
| cache-supplement.json |62b7a8adad53ffa09cb4f224d3006078cb037010f97547e643262ba3e9966954|
| offline-check.cjs |92d30df9725c91433170c392f7b38ac56927ff99039b202d963f2e8a5c05a4ce|

Root: `/tmp/manus-s5b-hermes-one-n2-admissions-r6-20261018`.

## Exact startup and build conservation

External startup receipt remains the original r5 path with SHA49496160ef9bd14ffdcc3ad816f15af1e38b931fd85dfd5fa99070c22fd98041. Loader pins that path/hash and PIDs8386/8408, checks regular non-symlink current-owner file without group/world write permission, status/build identity and PID agreement. Driver retains the full startup history/poststart/archive checks and current process/listener/cwd ownership validation. Fresh local owned-group capture matches original PID/start-time/group anchors. r6 contains no start-owned.cjs, launch-start.sh or copied startup receipt: no second startup is introduced.

Current build verification passes against the unchanged original manifest and full-tree SHA8a2f71ed0015b50091b2446f525bfadc7249fb8089f3b303233403b0a2ecb9c1. It validates all124 original files and reconstructs the original40 directories/modes into that digest. The three exact login.html/login.meta/login.rsc additions and four exact parent directories are separately validated for identity, modes, bytes and hashes. The driver hashes the supplement and requires equality with its binding before use. Unknown entries, altered originals/cache, changed directory modes, missing files and symlinks reject. This is not a wildcard cache exclusion or rebased build identity.

Build check occurs before browser navigation. Later navigation may create additional route caches; the package does not claim a post-navigation unchanged complete tree. A later build-conservation claim must account for any new cache entries explicitly. Do not silently expand this supplement or delete caches under the live server.

## Whole-package and behavioral review

Compared the complete r5/r6 file inventory and driver delta. Driver changes are package root, hash-bound cache supplement/helper and external startup loader. Task/admission/audit/witness/native matching/ledger/UI/cleanup bodies are unchanged. Copied core modules remain byte-identical; startup-related source assertions now reference the actual external r5 startup. Original source/dist identities, qualified asset binding, immutable archive/metadata/F2 inputs and budgets remain unchanged. Independently verified source/dist/module hashes, full installed dependency fingerprint and pure archive load, yielding accepted b9e62ed97d58eb2d56cdd9da30787baad4784e725a140f9bbc20b23dd496dd49.

Independently ran offline-check: PASS. Separately ran all15 JavaScript test files plus the Python wrapper-witness suite: all PASS. New negative fixtures cover original-file bytes/modes/removal, original directory mode, extra empty directory/file, cache bytes/modes/directory/removal/unknown path, symlinks, changed supplement digest/binding and wrong startup receipt/path/hash/PIDs. Closed admission launcher fails before live work.

Two residual test limitations must remain explicit:

1. Frozen r6 offline-check executes only the two new behavioral test files, despite hashing the broader suite. Its PASS alone is not evidence that every legacy behavioral suite ran. The separate independent all-suite execution supplies that evidence for this review.
2. Copied audit-helper-deadline.test.cjs and audit-integration.test.cjs still hardcode the r5 driver path. Reviewer separately reran both with only an in-memory path substitution pointing at the exact r6 driver; both PASS. This was a reviewer diagnostic, not part of the frozen package. Audit bodies are also byte-identical in the reviewed delta. Do not describe the frozen tests themselves as directly exercising r6 there.

These limitations are nonblocking for this exact source review because independent execution closes the current evidence gap. A future package revision should make its normal offline command reproduce the complete exact-source coverage. No hidden source fix or package mutation was made here.

## Minimal later admission binding

Preserve this GO-false binding as evidence; prepare a separate concrete binding for independent review before installation/execution. The package manifest need not change. Keep external r5 receipt path/hash, PIDs, original build/manifest/cache inputs, source/dependency/asset/archive/SID/settings identities and all limits exactly unchanged.

Bind every driver-required reviewed hash to the exact package entry, including currently null reviewedPackageSha256, reviewedScriptSha256, reviewedAdmissionsLauncherSha256, reviewedAuditWindowSha256, reviewedWrapperWitnessSha256, reviewedAuditCopyContractSha256, reviewedAcceptanceGateSha256, reviewedNativeResultMatchSha256, reviewedQaNextCacheAdmissionSha256, reviewedQaNextCacheSupplementSha256 and reviewedStartupBindingSha256. Reverify already populated dependency/process/archive/helper hashes; do not merely trust their inherited values.

Only after their evidence is current may a separate admission decision set sourceReviewGo, productHashReviewGo, provenanceReviewGo, freshBaselineGo, freshBuildGo, freshReadyGo, independentPackageReview, qaBuildReviewed, startupGo and admissionsGo true. startupGo here acknowledges the accepted existing startup, not permission to start services again. Record the authorization cardinality truthfully as newAdmissionsAuthorized=1 if the one task is actually authorized; this metadata field is not the driver's enforcement mechanism. Preserve one POST, zero new personal checks/preparation, at most one search and one fetched URL; no retry after uncertainty. Keep package.go and historical baseline.verifiedFresh as frozen package metadata rather than changing their hashes unnecessarily.

Before execution require exact package/binding/receipt bytes, unchanged owned listeners and groups, current original-build/cache conservation and installed dependencies, an absent new r6 task receipt, and current retained QA/main conservation at20/5/6 with spend3/3 and no open work. Preserve original startup pre/post archive summaries and historicalLast4EventArtifactContinuityProven=false. The driver additionally performs its own baseline/auth/current readiness/spend checks before POST.

Root separately reports one authorized ordinary GET /api/runtime-settings returned exact200 with Hermes enabled/available/ready/webAvailable=true, settingsVersion2 and the bound succeeded check, immediately followed by READ ONLY QA/main equality to b9e62ed…. This is operator-reported current readiness evidence, not an independently repeated GET in this review. It is a mutating-capable product read and was correctly followed by conservation checks. No extra GET is required solely for this review; the driver's original current readiness checks still apply before admission.

Source GO is not live N2 acceptance. Actual task-owned wrapper witness, managed results and paid receipts, audit/operator/UI byte equality, cited report, terminal/404 and owned shutdown remain unperformed. Failures/unknowns must remain actual history without replacement or rebasing. Final exact admission binding remains a separate decision.
