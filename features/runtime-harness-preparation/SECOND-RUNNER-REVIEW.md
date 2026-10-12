# S3 second independent runner/security review

Reviewed Autopilot snapshot `c1e36f94` (49-file returned snapshot, including untracked modules/assets) in `/tmp/cloudru-manus-s3-review`. **Verdict: CHANGES REQUIRED.** Original RUN-1–RUN-8 mechanisms are corrected in source, but the fix delta introduces two HIGH defects and one MEDIUM defect below. Root owns all execution evidence; this reviewer performed static inspection only and edited no application code.

Contract and trust boundary remain those in `AUTOPILOT.md`, `01_requirements.md`, `05_architecture.md`, and the detailed `features/runtime-harness-a/S3-AUTOPILOT.md`. Project recall was consulted. No universal isolation from deliberately trusted user commands is required or claimed.

## God-object growth (BLOCKING)

No scoped file reaches the 700-line rule.

## Security violations (BLOCKING / HIGH)

Original RUN-2 and RUN-8 are corrected in source: both handoff filters now remove Node loader variables; local helper fixtures pass a minimal nonsecret environment, canonicalize their own workspace, redirect `WORK_DIR` into their fixture directory and delete it in `finally`. Raw cwd/environment diagnostics are also in a private temporary subdirectory cleaned by the helper. Regression assertions exist. No pass claim is made here.

## Architectural concerns (HIGH / MEDIUM)

### RUN-9 — HIGH: the same-profile fix now prohibits the native installation it is meant to support

`packages/sandbox/assets/harness-prepare.py:25-36,56,102-103` snapshots every file, directory and mode under the whole managed `CLAUDE_CONFIG_DIR` before recipe execution and rejects any difference afterward. Preparation now correctly receives `managed_env`, but a legitimate command such as `mkdir -p "$CLAUDE_CONFIG_DIR/plugins"` or writing supported native settings/plugin registration necessarily changes that tree and fails preparation. The new test `harness-prepare-runner.test.ts`, “provides the managed native profile and rejects changes anywhere inside it,” explicitly locks in this incorrect rejection for `settings.json`. The agreed contract states: “The native install may intentionally modify its own supported plugin/config content; managed identity marker/platform launcher are not user overrides.” Freezing the entire native profile breaks that intended flow, even though merely checking the profile variables succeeds.

Fix direction: protect the managed identity marker, generated provider/profile environment and platform launcher, while permitting the selected source/recipe to create or modify its supported native plugin/config content. Add a positive same-profile installation fixture that survives through final launch, alongside negative protected-identity/loader overrides. This is a correction of excessive enforcement, not removal of protected provider identity checks.

### RUN-10 — HIGH: an expired deadline leaves the already-started operation unobserved

`packages/sandbox/src/deadline.ts:1-3` accepts a `Promise`, then immediately throws if the deadline has expired. All callers evaluate their SDK operation before invoking it, for example `withinDeadline(sandbox.files.write(...), deadlineAt)` in `harness-preparation.ts:28`. On the expired branch no handler is ever attached to `work`. If that already-started operation rejects—such as a file write rejected after the sandbox is killed—its rejection is unhandled even when the caller catches the expected deadline error. Under Node's default unhandled-rejection behavior this can terminate the API process. The same shape also starts a new operation before checking whether it is allowed any execution time. The new helper is used across task, validation, staging and cleanup paths, so this is broader than one fixture.

Fix direction: use a lazy operation factory so expiry is checked before starting new work, or at minimum always observe an already-started promise on every exit path; retain late-create handling as its separately owned lifecycle. Add a regression that catches the deadline failure and asserts that a later rejected operation produces no unhandled rejection. Root was asked to reproduce this bounded promise case; this reviewer did not execute it.

### RUN-11 — MEDIUM: closed-output timeout fix busy-spins for the remaining process lifetime

`packages/sandbox/assets/harness-prepare.py:82-87` now correctly continues supervising after stdout EOF, but when the selector is empty it runs `for ... in []` and immediately repeats `proc.poll()`/clock checks with no wait or sleep. An ordinary command redirecting its output to a file, such as `exec >build.log 2>&1; sleep 60`, therefore makes the Python supervisor consume a CPU core while the child waits. This persists until child exit or the preparation cap (up to 15 minutes), reducing available sandbox CPU for the actual install/build. The timeout regression checks elapsed time but does not expose this busy loop.

Fix direction: when no output descriptors remain, wait on the child with a bounded remaining-time timeout or otherwise block briefly while retaining deadline supervision; do not restore the original unbounded wait.

## Anti-pattern violations

No separate finding beyond the concrete new enforcement and deadline defects.

## Type / contract issues

The Unicode/log handoff envelope fix is coherent on inspection: Python emits UTF-8 JSON and truncates the serialized log portion to an envelope below the TypeScript 196608-byte limit, setting `truncated`; the bounded environment remains separately checked. No new handoff-format defect was found in this delta. Ordinary cwd/exports/PATH remain represented as data, and the task now uses the fixed observed Python launcher path while retaining the ordinary environment.

## Edge-case sweep

Checked changed profile bootstrap/integrity logic, output EOF, timeout/cleanup sequencing, expired deadline branch, late-create persistence failure, protected loader fields, Unicode output and fixture cleanup. RUN-9–RUN-11 are the resulting new findings. Existing source staging/digest and keyless-before-agent checks were traced and no additional regression was identified.

## Test quality

New tests cover managed profile variable presence, Node loader filtering, EOF timeout, Unicode output, late-create ID persistence failure, a stalled asset check and stalled interrupt kill. These are useful assertions for the original findings, subject to root execution. The whole-profile rejection test must be replaced with the allowed native-content versus protected-identity distinction in RUN-9. Add the RUN-10 rejection regression and a non-spinning closed-output test for RUN-11. Do not claim same-profile install acceptance from only `test -n "$CLAUDE_CONFIG_DIR"`.

## Process / done-ness gaps

Original finding closure by static inspection:

| Finding | Second-snapshot status |
| --- | --- |
| RUN-1: missing native profile env | Original cause fixed: `managed_env` is applied before Bash. Intended install flow still blocked by new RUN-9. |
| RUN-2: Node loader handoff | Fixed in both helper and TypeScript filter; explicit regression cases present. |
| RUN-3: timeout after output EOF | Original unbounded wait fixed; timeout fixture present. New busy-spin defect is RUN-11. |
| RUN-4: observer/preparation deadline | Identity, staging, preparation and CLI waits now use the shared deadline, and the extra preparation second is removed. New expired-promise defect is RUN-10. |
| RUN-5: late create skipped kill on ID-write failure | Fixed: failure is logged, bounded kill still runs, and ID persistence is attempted again after kill; regression present. |
| RUN-6: interrupt kill unbounded | Fixed by bounded cleanup helper; never-settling kill fixture present. |
| RUN-7: Unicode JSON expansion | Fixed with UTF-8 serialization plus total serialized envelope truncation; Unicode fixture present. |
| RUN-8: host environment/temp artifacts | Fixed in fixture launch environment and fixture-owned work paths; production diagnostics have private temporary cleanup. |

These are source/test-body closure statements, not test results or live S3 acceptance. The API/domain reviewer owns syntax lifecycle, admission/restart/CAS/fingerprint, and UI findings. Native activation for other runtimes remains out of scope.

## Production safety

Keyless sandbox creation and per-command FM injection are retained. Cleanup remains separately bounded. Helper asset loading/copying remains independent of repository CWD. Observed operator template/build identity remains honestly limited and does not claim an immutable image digest. No new network permissions or infrastructure changes were introduced by this reviewer.

## Suggestions only (LOW)

None.

## Skipped checks (transparency: what you intentionally did not check, why)

No tests, lint, builds, typecheck, network or live sandbox execution: root owns those. No application edits or commits. DB/API/UI review and real installation/artifact/cleanup evidence are separate gates.

Root subsequently reproduced both HIGH findings on this second snapshot: creating `$CLAUDE_CONFIG_DIR/plugins/demo` with protected provider fields untouched raised `Managed profile changed` (RUN-9); a caught expired `withinDeadline(Promise.reject(synthetic), ...)` still emitted `unhandledRejection` for the supplied work (RUN-10). These are root observations, not reviewer-executed tests.
