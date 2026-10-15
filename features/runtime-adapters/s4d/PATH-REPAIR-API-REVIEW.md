# Hermes PATH repair — API/caller source review

**Scoped source GO; no concrete API/caller finding.** Reviewed exact Autopilot `883760228f4aef1c6743849fd2aa1f48527d6ac5` against `2ceedf059cab09156962e959cee8807183fa74ac` through Git objects. Applied the previously read code-critic skill/fix-delta audit and `dz recall`. Read all seven changed files and actual preparation/manager failure paths. Native shell-init/guard implementation semantics are independently owned by the other reviewer; this report approves its caller integration, not aggregate live acceptance.

## God-object growth (BLOCKING)

None; focused helper work stays outside the manager/service bodies.

## Security violations (BLOCKING / HIGH)

None added in assigned caller scope. Restoration operates on the captured preparation PATH, before native FM dispatch. Credentials are neither passed into preparation/hook installation nor added to hook content. Existing owner/check/FM-generation and web-isolation contracts are unchanged.

## Architectural concerns (HIGH / MEDIUM)

None. `HarnessValidationService` calls guard installation and `verifyHermesPathRestore` with the same `result.env.PATH`, model/context, cwd and existing job deadline (`harness-validation.ts:285–288`). `SandboxManager` passes the matching captured handoff to guard installation, writes/chmods the runner, then verifies the hook again immediately before the existing native-dispatch block (`sandbox-manager.ts:433,449–450`). No new manager/service/table or independent PATH source was introduced.

## Anti-pattern violations

None added in caller scope. No retries, fallback runtime, reconstructed handoff or external service calls introduced.

## Type / contract issues

The public verifier is exported through the sandbox package and both callers use its exact parameter order. The preparation result object is not mutated: its cwd/env remains the authority used by executable observation, runner generation and verification. Restoration changes only the guest profile/init hook; it does not silently rewrite the saved recipe, material, source binding or handoff env.

Helper asset bytes, RuntimeAsset schema, adapter/parser constants and readiness/fingerprint code do not change in this delta. Therefore this patch does not automatically invalidate existing check receipts. This is a pre-acceptance Hermes candidate repair: root must bind new exact-source local/native evidence; previous candidate readiness or keyless native diagnostics do not establish acceptance of this product revision. No fabricated asset/hash drift is claimed.

## Edge-case sweep

- Both successful recipe validation and fresh user-task execution install then verify the managed PATH hook. Probe initialization uses the same manager guard path when its captured handoff has PATH.
- Undefined PATH yields the helper's explicit no-op; callers do not invent a replacement. The ordinary validated string PATH is supplied unchanged, including quote-bearing components.
- Guard/install/verification failures in the service flow through existing failed completion and finally cleanup; cancelled/deadline terminal predicates still control stored status. Partial hook writes are confined to the sandbox that cleanup owns.
- Manager verification failures occur before the credential-bearing native command; existing catch/finally retains cleanup and known-ID persistence. The existing `beforeDispatch()` inside the native command closure rechecks cancellation/deadline after the new asynchronous verification, so cancellation arriving during verification cannot dispatch native work.
- No Claude/Codex/OpenCode/WebRelay behavior is changed by the guarded Hermes branches.

## Test quality

The changed API tests execute real `HarnessValidationService.run` and real guard/verifier with mocked preparation/transport/persistence. They assert exact PATH-only hook bytes for compatible cwd, continued ordinary-env exclusion from profile config, and failed/confirmed cleanup with one kill when a managed overlay controls init order. Existing conflicting TERMINAL_CWD refusal remains. These are service/caller regressions, not realDB/native proof.

The changed manager fixture persists actual hook/config writes. Its new mutation occurs specifically when `/tmp/run-hermes.sh` is written, after installation verification; the test asserts rejection and zero invocation of that runner. Removing the final manager verifier would let the fixture native command execute, so this regression causally exercises the launch-boundary caller rather than only a standalone helper. Existing source/prompt assertions remain intact.

The guard's real-filesystem shell-init tests and native keyless baseline127/hookPASS evidence are acknowledged but not re-executed. The separate guard reviewer owns native behavior details and path policy findings; no duplicate concern is invented here.

## Process / done-ness gaps

Scoped source GO is independent of root's current full local gate run. The earlier2ceed selected task exact51 download/context proof and strict no-repair failure remain preserved; they are not upgraded by this source change. Final product live acceptance and native cancellation remain pending root receipts. The earlier `/tmp/manus-s4d-docs-draft` remains stale to2ceed and must not be published as evidence for88376022.

## Production safety

No deployment, descriptor refresh, VM/image, network, rate-limit or provider policy change in this diff. Current main acceptance/activation is unaffected by reviewing a detached candidate.

## Suggestions only (LOW)

None.

## Open questions for the parent

None requiring user clarification. Aggregate source disposition still depends on the independent guard review.

## Skipped checks (transparency)

No tests/lint/build/browser/runtime/provider/network operations or product edits. Only this report was written in the main repository. Test execution belongs to root/ops, native guard review to the separate Astra reviewer, and live acceptance to the authorized root flow.
