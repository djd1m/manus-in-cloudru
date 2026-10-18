# Independent exact-byte r5 and startup-only binding review

2026-10-18. **Scoped SOURCE/PACKAGE GO, and GO for the exact separately prepared startup-only binding below to invoke one reviewed QA API/UI startup attempt. No admission GO or actual startup acceptance.** The r4 historical-path blocker is repaired. Reviewer performed local reads, pure checks and the complete offline-check only; no live startup, DB, HTTP, E2B, FM or provider operation. Package/product untouched. dz recall consulted.

| Artifact | Independently reproduced SHA256 |
|---|---|
| package.json | c98599009a519a2568161c542ad2f8607f7591df43ab1c46bdd4d6624789f9b3 |
| GO-false binding.json | 619682365f58d68db480b8a2de266827f6f39837bbd136096023cd20569cd7ac |
| start-owned.cjs | c2318e8b55fd4fddcb11aea9a489a4da47df146ea0f1ad79cc9a637ec1a53ea0 |
| driver.cjs | 924fd99729e7c070776259cf04b620e436aff31da232d5ab3d35602174329729 |
| historical-receipt-gate.cjs | ddcaff2e4eeae81330978c577fa0a2d90a87eabe62f4fde596233caa57a91f99 |
| historical-receipt-gate.test.cjs | e31bc7117921c5de8794aa524ad990cc6e1e090447179abe6e2b3ce24a973e9e |
| offline-tests.json | 7d225010c4b8320bdc9df72ed491b7b2fc89149c9f4b83ae936a0eded0faf9c6 |
| separate startup draft | a790e6955ab671552836f070cf4d5f5c4bc966aeb0c2a27b696c92c959b27858 |

Package root is `/tmp/manus-s5b-hermes-one-n2-executable-r5-20261018`. Draft is `/tmp/manus-s5b-hermes-one-n2-r5-startup-binding-draft-20261018.json`; it remained separate during review.

## Repair and whole-package inspection

Startup hashes the new helper before importing it, and also requires its independent reviewed hash. The helper reuses the unchanged archived verifier, which requires exactly nine ordered absolute paths and validates regular non-symlink file identity, bounded size and SHA. It adds current-UID ownership and canonical-path checks, allowing the known macOS /tmp to /private/tmp alias. It does not broaden acceptance to arbitrary repository files. The actual prestart branch now invokes this helper instead of the erroneous /tmp-only predicate.

The real nine-path binding passes. Negative tests pass for foreign paths, traversal, wrong-position receipt, altered digest/content, symlink, canonical-path escape and wrong owner. Filesystem substitutions are test-only monkeypatches; no receipt files are modified. Relocated historical arrays still fail immutable archive input equality. Independently invoked the helper and loadBaseline on the exact startup draft: both pass, accepted projection SHA remains b9e62ed97d58eb2d56cdd9da30787baad4784e725a140f9bbc20b23dd496dd49.

Compared every package file against r4. Outside the new helper/tests and startup wiring, executable changes are r5 root rebinding in driver/launchers and corresponding test roots; documentation, package hashes and offline-check registration follow those changes. Archive conservation, owned-process identity, native matching, audit, wrapper, copy and acceptance modules remain byte-identical. Driver behavior changes only its fixed root. Both launchers point to r5; remaining r3/r4 root strings in offline-tests.json are historical lineage labels.

Independently ran `node offline-check.cjs`: exit0/PASS. This verified all registered executable/test/document hashes, closed startup/admission gates, pinned source/dist/module bytes, full dependency fingerprint, complete QA Next tree, F2 lineage, archive/public-metadata lineage and the complete offline behavioral suites. Candidate git HEAD/tree match 7a5687be412f64070dbfe68889ed82a5e9dd7915 / f723dc753fddddf4eab8b22f5385316ca000ba6b; tracked status is clean. Startup/task receipts and API/UI logs are absent. No live behavior is inferred from offline PASS.

## Exact startup draft decision

The draft changes exactly sixteen fields: thirteen reviewed hashes for package/startup/launcher and startup dependencies, plus freshBuildGo, independentPackageReview and startupGo=true. Independently matched every hash to the exact package. Source, asset, archive, metadata, SID inventory, historical inputs, budgets and target identities are unchanged. admissionsGo remains false; newAdmissionsAuthorized remains0; API/UI PIDs and reviewedStartupReceiptSha256 remain null. freshBaselineGo and freshReadyGo remain false. Driver-only reviewed hashes remain null. Thus installing this exact draft does not open admission.

This GO authorizes invocation of the guarded startup attempt, not an assertion that its future checks pass. Preserve the GO-false binding and this review as lineage; install only the reviewed draft without editing package or executable bytes. Recheck exact hashes immediately before invoking the existing strict-TLS launcher once. The launcher's environment gate must be explicitly supplied; do not run the admission launcher. The source/product review flags left false are later admission gates, not bypasses of startup's direct byte checks.

## Fresh evidence still mandatory

Startup must pass its own current port/source/dist/dependency/Next/private-config/asset checks; retained rows/settings/migrations/session/main-account constraints; all27 owned SID direct404 checks; and a fresh bounded READ ONLY QA/main comparison to the immutable archive immediately before API spawn. The accepted old comparator is lineage only. Any drift stops without rebaselining.

After API/UI health, require owned PID/start-time/group/listener/cwd identities, original post-start reconciliation readback and a second fresh archive equality. An actual READY_FOR_ADMISSIONS_REVIEW receipt then needs independent acceptance and actual current runtime/API readiness before any separate one-task admission binding. Failures must preserve owned shutdown results and UNKNOWN honestly; do not overwrite or retry an uncertain attempt.

Legacy Prisma prestart reads still have no shared wall-clock deadline. That documented limitation is unchanged and does not justify a blind second attempt if the first hangs. Public image metadata is expected file identity, not a running wrapper observation; the paid task witness remains mandatory later. Observed-now archive scope and historicalLast4EventArtifactContinuityProven=false remain unchanged. The r4 NO-GO note and all historical failed/unknown outcomes remain valid history.
