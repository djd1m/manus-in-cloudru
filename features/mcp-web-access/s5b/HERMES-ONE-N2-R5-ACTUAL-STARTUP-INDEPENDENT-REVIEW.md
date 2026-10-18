# Independent actual r5 startup review

2026-10-18. **Scoped actual startup GO. Separate admission binding NO-GO: the exact Next full-tree admission gate now rejects runtime-generated login cache files.** No Hermes task, personal check or provider operation performed by reviewer. Checks used local files/process identity, bounded health GETs and explicit READ ONLY database transactions. No service or database mutation requested. dz recall consulted.

## Actual source and receipt

Startup receipt SHA256 **49496160ef9bd14ffdcc3ad816f15af1e38b931fd85dfd5fa99070c22fd98041**, stable across review, reports OWNED_QA_SERVICES_READY_FOR_ADMISSIONS_REVIEW. Executed binding SHA a790e6955ab671552836f070cf4d5f5c4bc966aeb0c2a27b696c92c959b27858 equals the independently reviewed startup draft. Package c98599009a519a2568161c542ad2f8607f7591df43ab1c46bdd4d6624789f9b3 and startup source c2318e8b55fd4fddcb11aea9a489a4da47df146ea0f1ad79cc9a637ec1a53ea0 still match. Selected source/dist hashes and full installed dependency tree independently match. Admission remains false and task receipt is absent.

Receipt contains both required pre/post READ_ONLY_PRESTART_BASELINE_EQUAL summaries, accepted projection b9e62ed97d58eb2d56cdd9da30787baad4784e725a140f9bbc20b23dd496dd49, two READ ONLY transactions each and historicalLast4EventArtifactContinuityProven=false. Original poststart protected history/settings/migrations/FM/policy/main checks are true, active harness/open receipts0. Source-bound prestart receipt reports27 historical owned SID404; reviewer did not repeat those control GETs.

Independently performed another bounded READ ONLY QA/main archive comparison: same accepted projection. This confirms approved current full20 metadata,5 personal checks,6 completed receipts/spend3/3, main0 spend/receipts and retained settings. It is point-in-time safe-projection equality, not equality of hidden payloads or historical last-four continuity.

## Live process ownership and health

Fresh process capture/transition validation matches receipt: API PID=PGID8386, started Sun Oct18 16:40:13 2026; UI PID=PGID8408, started16:40:14. Listening PIDs on4234/3234 are exactly8386/8408. Their real cwd values match candidate root and apps/web respectively. Direct nonredirected API health, UI/login and main API health each returned200 at exact requested loopback URLs.

Startup parent8236 remains sleeping, with the two services in separate detached process groups. The reviewed main function has already saved READY and disconnected Prisma; no task/admission work is scheduled after that point. Child handles can retain the parent because children are not unref'ed. Parent liveness alone is not a blocker and does not imply startup is still doing work. Do not start another launcher or use parent termination as a substitute for identity-bound service cleanup.

## New admission blocker: Next runtime cache

Post-start full-tree recheck is127files/44dirs/3,865,808bytes, SHA **b1bddff13b478ede51db23d7a994435664e44c4aa43153d3fff601774c4a0ae3**, versus accepted124files/40dirs/3,848,065bytes/8a2f71ed0015b50091b2446f525bfadc7249fb8089f3b303233403b0a2ecb9c1. Every original external-manifest file has unchanged bytes/mode/SHA; none are missing.

Exactly three files were added under server/route-cache/APP_PAGE/feecd52744a2dc9b7b9301134f104ac56f1b6aa1a997d169ee6714db8453ee08/$/: login.html11366bytes, login.meta422bytes and login.rsc5955bytes, all0644, with four new directories. This is consistent with the startup login health GET materializing Next route cache. It is not a changed compiled build file, but the current exact driver setup lines191–197 rejects it with QaNextFullTreeMismatch. Simply changing the expected build hash also conflicts with the startup receipt's original manifest expectation.

Required resolution is a separately reviewed narrow operational conservation rule that still proves every immutable build file and carefully classifies runtime cache additions. Do not silently rebase the build, ignore arbitrary files, delete the live cache, rewrite startup history or disable the gate. Source/local tests and independent review must cover this distinction before opening admission. Successful runtime readiness alone cannot resolve this blocker.

## Current Hermes readiness scope

READ ONLY queries independently confirm one active retained session, Hermes enabled/settingsVersion2/latestCheck128fa21d-18d3-4cc9-a072-72d204ddb6cd, and that check succeeded with checkedAt2026-10-16T20:45:10.122Z. These rows do not themselves prove current API ready/available/webAvailable against the running configuration.

Reviewer deliberately did not call GET /api/runtime-settings: its source invokes ownerRuntimeSetting→ensureBase/upserts and settlePersonalCheck. It is a mutating-capable product read, even when retained rows are expected to remain unchanged. One separately authorized normal root GET with the existing session is reasonable to obtain current readiness, followed by explicit READ ONLY safe-projection equality. Capture only safe Hermes enabled/available/ready/web.available/settingsVersion/latestCheck identity/status fields; do not expose session or provider material. No new personal/task POST is needed. A mismatch stops and is recorded rather than normalized.

After runtime-cache handling is independently resolved, separate admission still needs current API readiness, exact owned startup receipt/PIDs, current source/dependencies/build conservation and its own closed-to-open binding review. Actual one-task witness/results/ledger/audit/UI/report/cleanup acceptance remains entirely unperformed.

## Minimal versioned operational remedy

Use a distinct r6 admission-only package. Pin an explicit startupReceiptPath to the immutable r5 startup-receipt.json and SHA49496160ef9bd14ffdcc3ad816f15af1e38b931fd85dfd5fa99070c22fd98041. Preserve r5 files and the original service identities; no second startup or copied/reissued startup receipt. Keep the original build digest as the startup/build identity and all accepted archive inputs unchanged.

A narrow build-conservation helper can reconstruct the original full tree after separately verifying exactly the three known runtime cache files and four directories. Require the original tree digest, and bind the additions through a distinct cache supplement with exact paths, modes, sizes and hashes. Reject every unknown addition, symlink, original-file change or cache-file change. The cache-file SHAs observed here are login.html aa411fadae374a45b0b449420f1e3ce81f5ea187f09456de7c5babbd7071cb9f; login.meta35f9b1dbcefeca4ad627a1baa4d0f44e172d4bbd3a1e370496f8fb1fa203a37c; login.rsc1df0fe1385b2a74d99fb976e2445e3a52e602666f5e6e93e80685e2bd82f3c38. A future additional cache entry should fail pending review rather than silently widening this exception.

Regression tests must exercise the original tree, this exact runtime supplement, altered original/cache bytes or modes, unknown extra entries and symlinks, plus wrong external receipt path/hash/PIDs. Keep the existing owned-group anchors, source/dependency checks, archive comparisons, ledger/task limits and admission receipt freshness checks. Independently review r6 exact bytes and its separate binding before any task admission.
