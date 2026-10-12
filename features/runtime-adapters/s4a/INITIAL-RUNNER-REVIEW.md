# S4a initial independent runner/parser review

Snapshot `7b781bac-19da-527f-a8ee-fea5339c6e06`, applied as uncommitted tracked/untracked files on base `259483e` in `/tmp/cloudru-manus-s4a-review`. **Verdict: CHANGES REQUIRED.** Reviewed actual source and test bodies against the approved S4a requirements/architecture/Autopilot brief, using code-critic. Root runs tests and live acceptance; this reviewer executed neither and made no application changes.

Scope: Claude parser/command adapter, v4 execution-plan accessor and runner consumption, model metadata, keyless profile/credential handoff, source/recipe and cancellation/artifact compatibility. API authorization/readiness/ownership/UI are independently reviewed.

## God-object growth (BLOCKING)

No scoped finding.

## Security violations (BLOCKING / HIGH)

### S4A-RUN-1 — HIGH: all v4 launches receive npm egress, including the personal probe and passive tasks

`packages/sandbox/src/sandbox-manager.ts:173-175` chooses `npm-bootstrap-v1` when either an inner recipe exists **or** the outer snapshot is v4. All new personally authorized user tasks and personal probes are v4, so even a managed base probe with `executionPlan: null` and a passive/manual user plan receive the package-registry allowlist. The approved architecture explicitly requires the personal probe to use the private FM/DNS profile; retained S3 behavior grants npm only to selected recipe sandboxes. This expands network permissions merely because the authorization envelope changed. It is an actual factory option passed to production, not only a label or UI discrepancy.

Fix direction: derive network policy from the trusted inner execution purpose/recipe, retaining default FM/DNS for personal base probes and nonrecipe tasks. Add factory-boundary assertions for v4 probe, v4 passive/manual and v4 recipe execution; only the last should select npm-bootstrap.

## Architectural concerns (HIGH / MEDIUM)

### S4A-RUN-2 — HIGH: unknown or malformed native terminal records are accepted as success

`packages/sandbox/src/claude-event-parser.ts:106-112` emits `task_complete` for every `type: result` object except `is_error === true` or exactly `subtype === error_during_execution`. For example `{type:'result', subtype:'unexpected_terminal'}` and `{type:'result'}` produce an empty successful result; another error subtype without a correctly typed true flag follows the same branch. `SandboxManager` then treats `resultText !== undefined` plus CLI exit 0 as native success, and a personal probe with the expected artifact can be accepted. The new removal of the summary-file fallback is correct but does not close this fail-open terminal parser. The approved native-evidence contract says unknown/missing terminal outcomes cannot succeed, and observed fixtures identify the actual success shape.

Fix direction: explicitly recognize the supported successful terminal shape and fail closed on unknown/malformed terminal records, preserving `is_error: true` precedence and nonzero-process failure. Add parser and runner/probe negatives for unknown subtype, missing/invalid terminal flags and absent terminal; keep recovered tool exit 17 followed by an actual successful terminal as a positive case. Do not let simplified historical mock result objects redefine the real CLI success contract.

## Anti-pattern violations

No additional scoped finding.

## Type / contract issues

No further concrete implementation defect identified. The canonical `executionPlanOf` is used in task source loading, sandbox source staging and context generation. V2 still requires passive eligibility; v3 still checks its selected source binding/entries. Recipe selection is taken from the unwrapped plan, while v4 controls captured model/context authorization. Existing path, source-digest, recipe and protected-profile checks are not removed by this adapter extraction.

The shared metadata lookup supplies M2.5 context 196608 to both command and preparation paths and is included in the preparation fingerprint. Unknown metadata is refused rather than guessed; saved unknown models are not replaced here. The managed base initializer reuses the shipped keyless helper with no user recipe, then injects FM only at agent command dispatch for v4 launches. Historical schemas remain parseable through the shared union/accessor; no live legacy execution claim follows from source inspection.

## Edge-case sweep

Reviewed nested `user.message.content.tool_result` handling, native use-ID retention, string/block output truncation, fatal `is_error` precedence, nonzero CLI exit, missing native result, exact probe artifact, v4 wrapped source/recipe selection, cancellation dispatch, fixed deadlines, PATH/environment restoration and cleanup. The parser correctly keeps recovered tool errors as tool results rather than setting the runner's fatal-error flag. Assistant API diagnostic text remains a message; the terminal error controls final failure. The unsupported terminal fallback is S4A-RUN-2.

## Test quality

### S4A-RUN-3 — MEDIUM: v4 source/recipe runner compatibility is not exercised

The new `claude-runtime-adapter.test.ts` exercises only the v4 managed probe; `runtime-launch.test.ts` checks a v4 user envelope containing a v1 manual plan. Existing source corruption and recipe/deadline tests still use v2/v3 directly. No inspected fixture runs the new v4 wrapper around a selected v2 source or v3 recipe through source loading/staging/context/runner behavior. These are the compatibility paths explicitly required by the S4a plan, and are precisely where the extraction changes branch selection. Add focused v4-v2 and v4-v3 behavioral regressions, including retained source entries/overlay, one recipe rerun, keyless setup, model context, and their distinct network policies. Root's mandatory S3 browser gate remains necessary as well.

The derived parser fixture accurately labels itself synthetic and cites descriptor receipts instead of claiming raw captured JSONL. Its current assertions cover nested result ID, block/string output and contradictory `subtype: success` with `is_error: true`; they do not cover S4A-RUN-2's unknown/missing-terminal cases. The v4 probe test checks keyless create but omits its network profile, masking S4A-RUN-1. No passing-test claims are made by this reviewer.

## Process / done-ness gaps

Actual personally owned check → selected source/recipe task → exact artifact and cancel/cleanup live evidence remains root-owned. Existing global Claude native receipts do not prove a user's readiness or close this slice. No Codex/OpenCode/Hermes or S5 acceptance is implied.

## Production safety

The focused command adapter retains absolute observed launcher execution with post-login `/usr/bin/env --` restoration for handoffs, literal quoting and protected command-only FM env. Profile/provider/loader settings checks, workspace preflight, per-step Bash status handling, deadline/cancellation guards, late-create identity and cleanup paths remain reused. Valid artifacts are still persisted before final completion/cleanup handling. The two HIGH findings above must be corrected before runner approval.

## Suggestions only (LOW)

None.

## Skipped checks (transparency: what you intentionally did not check, why)

No tests/typecheck/build/network/provider/live execution or application edits: root owns execution; Autopilot owns coding. API transaction authority, latest-check CAS, generation invalidation, internal-task HTTP boundaries and UI were assigned to the sibling reviewer. No new infrastructure, generic runtime framework or universal trusted-code isolation requirement is introduced.
