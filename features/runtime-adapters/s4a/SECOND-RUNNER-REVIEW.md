# S4a second independent runner/parser review

Reviewed the actual clean detached commit **`afd6dad333302e65c16a4d0c1677c1a8ac8e59a5`** in `/tmp/cloudru-manus-s4a-review`. **Scoped static-review verdict: GO. S4A-RUN-1–3 are closed by code and regression assertions.** No new blocking defect was found in the runner/parser fix delta. Root owns test execution, independent API/readiness review and real personal-check/task acceptance; this report does not claim those gates passed.

## God-object growth (BLOCKING)

No scoped finding.

## Security violations (BLOCKING / HIGH)

**S4A-RUN-1 closed.** `SandboxManager` now selects `npm-bootstrap-v1` only for an actual unwrapped v3 recipe plan. V4 personal probes and v4 passive/manual plans use the existing default FM/DNS policy, while all v4 sandbox creation remains keyless. The probe fixture and new v4 passive-source fixture explicitly assert `networkProfile: undefined`; the v4 recipe fixture asserts the npm profile. Authorization envelope version no longer widens egress.

## Architectural concerns (HIGH / MEDIUM)

**S4A-RUN-2 closed.** `parseClaudeStreamJson` emits successful completion only for the observed combination `subtype: success`, `is_error: false`, and a string `result`. Other `result` envelopes emit an error, including unknown subtype, error subtype with a false flag, missing flag and malformed result. The manager still independently requires exit code 0, no fatal parser error and a received native success before collecting/persisting artifacts. A probe additionally requires the exact nonce artifact. Recovered nested tool errors remain nonterminal tool results; they do not poison a subsequent genuine native success.

New parser negatives exercise the rejected terminal shapes and bounded terminal/streamed text. Runner negatives provide an available artifact but omit or replace the native terminal and require failure plus cleanup. These are behavior checks capable of catching the original fail-open branch.

## Anti-pattern violations

No new scoped finding.

## Type / contract issues

The v4 envelope now includes adapter and parser versions. `SandboxManager` checks selected model/context, metadata version and these execution versions before allocation. The canonical metadata source still supplies M2.5 context 196608 and refuses unknown metadata without substituting a different saved model or guessed context. Preparation fingerprints include selected context and metadata version.

The `executionPlanOf` accessor remains used by source loading/staging and context generation. V2 passive guards and v3 source/recipe selection remain active after unwrapping; historical plan schemas remain readable. No additional wrapper/metadata regression was identified in the inspected code.

## Edge-case sweep

Rechecked terminal precedence, malformed/missing terminal, nonzero process exit, recovered tool failure, bounded string/block output, exact probe artifact, passive versus recipe network policy, keyless initialization, command-only FM injection, source staging and selected context/overlay. The parser retains native tool-use IDs for correlation. No new runner lifecycle branch or duplicated cleanup runner is introduced by these fixes.

## Test quality

**S4A-RUN-3 closed at static review.** `v4-plan-runner.test.ts` now drives the actual sandbox manager with a v4 envelope around a v2 source and asserts exact source staging plus the managed context's selected instruction path, keyless create and default network. Its v4-v3 case drives the recipe branch and asserts the selected recipe written for execution, recipe network policy and handoff cwd in the final launcher. This supplements the existing v4 base-probe and legacy/S3 tests; it does not pretend that fake sandbox writes prove actual CLI consumption.

The existing tests continue to cover nonzero CLI exit after a result event and fatal `is_error` despite a nominal success subtype. The new targeted fixtures cover the prior gaps. This reviewer inspected tests but ran none.

## Process / done-ness gaps

Root must still execute the returned commit's full required suites, mandatory S3 browser regression and actual owned personal check → selected task → artifact/cancel/cleanup acceptance. API generation/latest-check identity/ownership and normal/internal HTTP boundaries remain the sibling reviewer's scope. This GO is limited to the runner/parser/model/plan integration reviewed here.

## Production safety

The Claude command adapter retains the repaired post-login `/usr/bin/env --` literal restoration, quoted cwd, conditional TERM/CI defaults and absolute observed launcher path for handoffs. Only protected FM/model/context values enter the SDK credentialed command env; the key is not rendered into launcher contents. V4 base initialization uses the existing nonsecret helper without a user recipe, and v4 recipe execution reuses the same protected native profile path. Previously accepted workspace preflight, raw Bash step-status, native-settings/provider checks, cancellation-at-dispatch, fixed deadline, known-ID and bounded cleanup machinery remain intact.

## Suggestions only (LOW)

None required for this scoped delta.

## Skipped checks (transparency: what you intentionally did not check, why)

No tests, builds, typecheck, network/provider/live calls, application edits or commits. Root owns execution and live evidence; sibling reviewer owns API/DB/UI correctness. No other-runtime or S5 readiness claim is made.
