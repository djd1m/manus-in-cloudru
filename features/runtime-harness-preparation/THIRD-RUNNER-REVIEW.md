# S3 third independent runner/security review

Snapshot `113aee31`, applied with tracked and untracked files to `/tmp/cloudru-manus-s3-review`. **Verdict: CHANGES REQUIRED — RUN-9 remains partially open.** RUN-10 and RUN-11 are corrected in code with targeted regression assertions. A separate MEDIUM ordinary-environment regression is recorded below. Static review only: root runs tests and live acceptance; no application files were edited by this reviewer.

Reviewed the Python helper, preparation/deadline wrappers, task sandbox manager, related fixtures and the new cleanup-attempt policy. The gated S3 trust boundary still permits owner-trusted native plugin/config setup and does not require universal isolation from trusted executable code.

## God-object growth (BLOCKING)

No finding in the scoped delta.

## Security violations (BLOCKING / HIGH)

Protected generated `runtime-env.json` and `profile.json` hashes/modes, profile-root mode, protected exported provider/loader fields and keyless-before-agent injection remain checked. A remaining native-settings protection question requiring actual CLI precedence evidence is recorded separately below, rather than being presented as a verified credential exploit.

## Architectural concerns (HIGH / MEDIUM)

### RUN-9 — HIGH, partially open: ordinary installed plugin assets are still rejected globally

`packages/sandbox/assets/harness-prepare.py:25-37` now hashes only the two managed identity files, allowing small ordinary settings/plugin files to change. However it still walks the entire native profile and rejects every symlink and every regular file larger than 1 MiB, even when that entry is unrelated to managed identity. A selected native installation producing `$CLAUDE_CONFIG_DIR/plugins/demo/bundle.js` of 1 MiB + 1 byte, or normal package links under `plugins/demo/node_modules/.bin`, fails as “Managed profile contains an unsafe entry” despite leaving provider/model identity untouched. Such generated install output is distinct from S2's imported-source archive limits. The S3 contract explicitly permits native plugin/config content and asks for protection of known managed identity/provider/loader fields; it does not impose this blanket post-install profile-content restriction.

Fix direction: validate the specific protected identity files/root and known provider/loader configuration boundaries without globally rejecting unrelated native package assets. Add positive fixtures for a normal installed bundle over 1 MiB and a supported local package link, alongside negative protected-identity changes. If a particular native artifact is deliberately unsupported, give it a precise supported-format reason rather than classifying all native profile content as a protected invariant.

## Anti-pattern violations

The previous EOF busy loop is fixed: when no selector entries remain, the helper now waits on process completion in bounded intervals instead of continuously polling. No replacement semantic deadlock was found in this loop on static inspection.

## Type / contract issues

### RUN-12 — MEDIUM: the loader denylist also removes ordinary NODE_ENV

`packages/sandbox/assets/harness-prepare.py:17` and `packages/sandbox/src/harness-preparation.ts:56-58` forbid the complete `NODE_` prefix. Therefore a legitimate `export NODE_ENV=production` is silently absent from the final handoff and credentialed CLI environment. `NODE_ENV` selects ordinary application/package behavior, not a loader/startup hook. The contract requires preserving ordinary exported variables and an explicit protected-loader denylist. Existing tests assert that an invented `ORDINARY_EXPORT` survives but do not cover this common Node application variable.

Fix direction: enumerate the protected Node loader/trust/startup fields needed for the selected runtime while preserving ordinary `NODE_ENV`; add a positive ordinary-Node-environment assertion and retain negative `NODE_OPTIONS`, `NODE_PATH` and certificate-override cases. This is a functional correctness concern, separate from the HIGH native-install blocker.

## Edge-case sweep

RUN-10 is fixed: `withinDeadline` supports lazy factories, checks expiry before invoking them, and immediately observes any already-started promise even on its expired exit. Callers in preparation, staging and task execution now use lazy operations for new work. Tests explicitly assert lazy work is not started after expiry and an already-rejected supplied promise produces no unhandled rejection.

RUN-11 is fixed: `proc.wait(timeout=...)` is bounded by the remaining recipe interval when stdout has closed. The new helper fixture measures supervisor CPU time for a one-second closed-output child, in addition to the existing deadline fixture. The code still kills/reaps on timeout and retains bounded serialized handoff output.

The original RUN-1–RUN-8 changes remain present: same managed env is supplied to Bash, generated identity is checked, Node loader exports are removed, output/Unicode serialization is bounded, cleanup attempts are bounded, and host fixtures have minimal environments/private work paths. RUN-9 and RUN-12 qualify the usability of the resulting handoff/profile.

## Test quality

The updated native-profile test now correctly accepts an empty ordinary `settings.json` and rejects mutation of `runtime-env.json`. That establishes the narrow fix but misses installed large files/links and ordinary `NODE_ENV`, which are the concrete remaining cases. Deadline and closed-output tests exercise the relevant risk rather than only checking implementation strings. No test pass is asserted by this reviewer.

## Process / done-ness gaps

Root's previous-snapshot observations confirmed RUN-9's original whole-tree freeze and RUN-10's unhandled rejection; they do not substitute for running the new snapshot. Independent DB/API/UI review and real profile/install/CLI/artifact/cleanup acceptance remain separate gates.

## Production safety

The new `cleanup-retry.ts` reserves one attempt per explicit request/startup pass, prevents retries until the persisted timestamp, and imposes a 60-second cooldown after the third attempt before a new cycle. Its focused test asserts the backoff/cycle boundaries. API/task persistence uses compare-and-set reservation fields for retry claims. No issue was identified in this pure backoff policy itself.

The API/domain reviewer is examining known-ID persistence failure on the normal create path followed by failed kill; that can leave cleanup unresolved without a persisted ID even though detached late-create recovery now has a cache. That finding belongs to the sibling report, not a duplicate runner finding. This scoped report does not give the complete lifecycle a blanket GO.

## Suggestions only (LOW)

None.

## Open questions for the parent

The helper now accepts arbitrary content in native `settings.json` but protects only generated `runtime-env.json`/`profile.json` and shell-exported values. A native settings `env` object containing known provider/loader fields is not examined. Root should verify the actual installed Claude CLI's precedence/behavior for those specific fields and, if it can override managed state, require a targeted refusal/rebuild of that known configuration channel while keeping plugin/hooks content allowed. This is a bounded known-field check, not a request to prevent arbitrary behavior from owner-trusted plugins or hooks. No actual CLI override result is claimed by this reviewer.

## Skipped checks (transparency: what you intentionally did not check, why)

Tests/typecheck/build/network/CLI/live sandbox execution: root owns them. DB transaction and UI lifecycle correctness: sibling reviewer. No application edits, commits or infrastructure mutations.
