# Independent build operations pre-review

**CONDITIONAL / NO EXECUTION GO: fix cleanup ownership before launch.** Reviewed build.py SHA-256 `6dc1a969f0eaa8b4e510f5ca236ee63d8528015755e71badee007ff6ac25d567` and import-template.mjs SHA-256 `7e1e47302b8bb62854ee64b9107c277650f8ea7193f9d0759f1d64f827e6cc12`, under `/tmp/manus-s5b-build-ops`. Package/binding match. Both GO flags are false; candidate bindings are null; no phase receipts were present. Read-only review, no helper launch, VM/cloud connection, Docker operation, template import, provider call or source edit. Only this report was written. Applied repository AGENTS, code-critic and project-memory recall.

## God-object growth (BLOCKING)

None in this bounded operational package.

## Security violations (BLOCKING / HIGH)

**HIGH — cleanup does not establish remote ownership.** `build.py:153,185–190`: directory creation uses exist_ok=False, but finally unconditionally connects to the derived remote path and unlinks software_proxy/build_ca. If that path already exists (reused nonce or previous operation), mkdir correctly refuses; finally nevertheless deletes its files. The same deletion happens after an earlier broker/readiness failure before this run even attempts directory creation. This contradicts the package's promise to remove only owned scoped secrets and can break a different running build. Gate deletion on proven ownership of this invocation's fresh directory; retain an explicit unresolved state for uncertain creation and require exact readback instead of deleting a merely derived path. A creation marker tied to this invocation can support readback. Do not treat presence of the path or matching suffix alone as ownership.

The scoped-secret boundary otherwise matches the intent: the actual existing bootstrap-proxy.mjs accepts authenticated CONNECT only for its software host allowlist on port443, listens on Mac loopback, and holds upstream proxy credentials only in the Mac process. VM receives a newly generated scoped broker key, not upstream credentials. build.py forces NODE_TLS_REJECT_UNAUTHORIZED=1 and trusts the explicit public CA. Dockerfile source/hash review remains mandatory: string checks alone do not certify its shell behavior. No secret values were read or printed during review.

## Architectural concerns (HIGH / MEDIUM)

No added architectural requirement. Phase one builds/pushes an image, phase two imports an immutable digest; neither activates an accepted asset. Root's future accepted candidate remains a prerequisite. Current unaccepted candidate/helper/Dockerfile repair is outside this operational verdict.

## Anti-pattern violations

No separate finding.

## Type / contract issues

Actual local E2B **2.46.1** source was inspected in `/tmp/cloudru-manus-s5b-repair1-review/node_modules/e2b/dist/index.js`: Template.buildInBackground(template, name, options), cpuCount/memoryMB, apiUrl/apiKey and signal usage match the script. It requests one template then triggers its build; interruption between those calls can leave an allocated template, which the receipt correctly treats as unknown without retry. getBuildStatus accepts camel-case input templateId/buildId and returns templateID/buildID; the identity comparisons are correct. No unsupported SDK method/options issue found.

The phase-two runtime resolution intentionally uses the main Library release, not the review checkout; root must retain/verify that actual SDK dependency at execution. No cloud behavior is inferred from this source check.

## Edge-case sweep

Known command failures and timeout exceptions become UNKNOWN_BUILD_OR_FAILED, not success or automatic retry. Docker build and push each have one explicit invocation and separate attempted flags. Phase two likewise has one buildInBackground invocation and retains late/unknown outcomes. Cooperative waits do not cancel remote Docker daemon work or cloud builds; package wording explicitly says so. Root owns external watchdog and readback before any subsequent operation.

Cleanup stops retained local Popen handles, not unrelated processes. VM cleanup failure overwrites successful build status and blocks import. The remote-ownership defect above must be corrected; it is not excused by a low collision probability.

## Test quality

No tests or executable scripts were run, as assigned. No image/template functionality, cloud cancellation or live SDK behavior has been proved.

## Process / done-ness gaps

Future candidateRoot, helper/Dockerfile/proxy hashes, candidateCommit, nonce and Mac Node path must be bound by root after independent source acceptance. Null bindings are expected and the build entry fails closed. No operation is approved against the current unaccepted product revision. Changed drivers require new hashes/re-review.

Root must use a fresh nonce/opdir/private state and preserve receipts. The script checks helper and Dockerfile bytes, materialized patch hashes, qualified input hashes, selected parent, complete build-arg keys/values and host-injected helper hash. candidateCommit is a root assertion rather than a git-HEAD measurement; root must bind it to the reviewed source tree. This does not require additional automated architecture work.

## Production safety

ROOT resolves to the physical Mac path and both operation/private directory modes are checked as0700. Context must be new; each of four archived files is regular/non-symlink with exact bytes. Archive members are explicitly limited; extraction accepts only those names and uses the Python data filter. Software proxy assignments use shlex.quote; remote Python literals use repr and subprocess argument arrays. No shell interpolation of the scoped key occurs. Secret files are outside the four-file build context and chmod0600. The CA bundle is built from the Mac `/etc/ssl/cert.pem` plus public CA, not read from the VM; it contains public trust material.

Pinned SSH settings require strict host-key checking and a known-hosts path. The inspected existing plist contains ExitOnForwardFailure=yes, which is retained for the new loopback reverse forward; the long-lived accepted tunnel is not modified. New tag and alias incorporate the bound commit prefix and nonce. No accepted alias/image is directly overwritten by the specified names. Successful import requires the exact immutable-digest receipt plus confirmed scoped-secret cleanup; it writes no operator asset or activation.

## Suggestions only (LOW)

None.

## Open questions for the parent

After fixing ownership, bind the actual accepted candidate and actual launch watchdog/readback policy. Do not infer build/import success or cancellation from this static review. No additional user permission flow is introduced here.

## Skipped checks (transparency)

No VM prerequisites, Python tar filter availability, registry reachability, E2B API version/runtime behavior, final candidate proxy contract, final marker/symlink fixes, live secret cleanup or installed image MCP behavior were tested. Those remain execution/source-acceptance work owned by root and the separately assigned Autopilot/review tasks.


## Ownership fix re-review — 2026-10-16

**SCOPED GO for the corrected operational driver design; execution GO remains false.** Reviewed exact build.py SHA-256 `d9984e751926e00f553b30f6fcadbfbffcaa036d72b338266d97d964c58c698d`; import-template.mjs remains `7e1e47302b8bb62854ee64b9107c277650f8ea7193f9d0759f1d64f827e6cc12`. Package and binding match. All future candidate bindings remain null and both GO flags remain false. This addendum resolves the preceding HIGH finding for these bytes; no VM/cloud connection, helper/test execution or source edit was performed.

Creation now uses a fresh random invocation marker, created exclusively only after mkdir succeeds. Ownership is asserted only after readback checks the exact marker, regular nonsymlink marker with0600 mode/current UID, and nonsymlink directory with0700 mode/current UID. The receipt stores only a marker hash. A failed mkdir against an existing directory cannot write this invocation's marker and therefore cannot qualify that directory as owned.

When creation was attempted but its result is unproven, finally makes a bounded readback; no proof leaves UNKNOWN_REMOTE_OWNERSHIP_NO_UNLINK. When creation was never attempted, cleanup returns skipped_unproven_owner without a VM command and preserves the earlier failure. Confirmed ownership is rechecked remotely during cleanup; a mismatch deletes nothing, records unsuccessful cleanup and fails the operation. Both secret paths must be regular same-UID files (or absent) before either is unlinked; only software_proxy/build_ca are targeted. Cleanup exception or failed verification prevents PUSHED_IMMUTABLE from remaining a successful outcome, so phase two stays blocked.

No new defect was found in this fix's creation/readback/cleanup control flow. vmDirOwned denotes previously established ownership; cleanup can subsequently fail its recheck, with vmScopedSecretsAbsent=false and FAIL_SCOPED_SECRET_CLEANUP, so that historical flag is not mistaken for successful cleanup. The reported offline sentinel test was read in REVIEW.md, not independently executed here.

Final accepted candidate/source hashes, exact digest qualification, fresh launch bindings, external watchdog and unknown-outcome readback remain separate root prerequisites. This scoped source verdict neither enables either GO flag nor proves a successful Docker build, template import or live secret cleanup.


## Build log / frontend / preflight delta — 2026-10-16

**SCOPED GO for this operational delta; execution GO remains false.** Exact build.py SHA-256 `fbff34a2bb549caec9537e8ebebb3e8aa0151d1d899682ed2279cf08d2e042f1`; unchanged import-template.mjs `7e1e47302b8bb62854ee64b9107c277650f8ea7193f9d0759f1d64f827e6cc12`. Package/binding match, both flags false and candidate bindings null. No new substantive finding. Earlier marker ownership checks and guarded cleanup remain intact.

The syntax-directive check runs before helper materialization or operational subprocesses, rejecting the external Docker frontend request. Actual final Dockerfile acceptance/hash binding remains separate; this review makes no claim about its eventual contents.

The preflight performs one explicit HTTPS HEAD to the fixed pypi.org/simple/mcp/ URL with an explicit HTTPS proxy, empty NO_PROXY/no_proxy, verified default TLS context using the staged CA, no redirect handling, no body read and no retry loop. Proxy authentication comes from the scoped URL. Local Python urllib implementation was read: ProxyHandler builds Proxy-Authorization, and AbstractHTTPHandler moves it to CONNECT tunnel headers and removes it from origin request headers. Thus this usage does not send proxy authentication to PyPI. No TLS bypass appears. This was source inspection, not a live VM interpreter/network check. Only HTTP status and exception class return; the proxy URL/auth is passed in SSH stdin, not command arguments or receipt. The8-second socket timeout and15-second SSH wait are cooperative bounds, as already documented. Non200/error aborts before dockerBuildAttempted, then enters owned cleanup.

Docker stdout/stderr now go solely to an exclusively created nonsymlink0600 build.log under the proven private remote directory. Only its path is put in the receipt; no raw log is printed or copied back. Treat that retained file as private diagnostic material, not automatically sanitized output. Its existence is not proof the build ran or succeeded. Ownership loss/cleanup failure still prevents a successful receipt; no template-import change was made.

Root's accepted final candidate bindings, external watchdog/readback and actual build/import evidence remain prerequisites. No helper, VM/cloud command, Docker build, provider/model request or test was run by this reviewer.
