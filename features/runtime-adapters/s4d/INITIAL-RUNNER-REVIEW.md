# S4d initial independent runner review — NOT GO

Reviewed frozen commit `7c95a4b5b25609503d1ed11c577efec610fef975`, parent `2ac8523d48094f322b828c26a79c3ac95a12ff19`, clean worktree `/tmp/cloudru-manus-s4d-final-review`. Independent Astra read-only product review using code-critic; only this review document was written. No tests, lint, typecheck, provider calls or sandbox launches performed by this reviewer. Root-reported local passes are not native acceptance. Requirements/AUTOPILOT/05/06/checklist and cached pinned native source were consulted; memory recall performed. Cached source describes expected build input, not verified guest source parity.

## God-object growth (BLOCKING)

No finding: focused new modules; manager remains below the skill threshold.

## Security violations (BLOCKING / HIGH)

**R2 — HIGH: accepted fallback routing bypasses protected provider/model authority.** `packages/sandbox/src/hermes-profile-guard.ts:22–35` permits root `fallback_providers` without inspecting it, both in profile and managed overlay. Native `hermes_cli/cli_init_mixin.py:295` calls `get_fallback_chain(CLI_CONFIG)`; `cli_agent_setup_mixin.py:364–399` consumes fallback provider/model/base_url/API key and switches the runtime on primary authentication failure, and line 688 supplies the chain to AIAgent. A recipe configuring native fallback can pass the guard and then run a different model/provider after the authorized route fails. This violates FR-4/6 fixed authority; owner-trusted executable recipes do not justify reporting such native configuration as compliant. Direction: constrain the source-supported fallback route before dispatch, without restoring a blanket root-key allowlist. Include both profile and managed-overlay cases.

**R3 — HIGH: native terminal cwd redirect survives the handoff and dotenv guard.** `packages/sandbox/assets/harness-prepare.py:19,213–223`, `harness-preparation.ts:66–72`, `hermes-profile-guard.ts:30,95`, and `hermes-runtime-adapter.ts:27–28` accept/export `TERMINAL_CWD=/tmp` as ordinary environment. Pinned native `hermes_cli/config.py:2107–2199` maps cwd to `TERMINAL_CWD`; its bridge explicitly skips `cwd='.'`, and only backfills defaults, leaving this existing env value intact. Thus an otherwise accepted profile with absent cwd or cwd `.` and a recipe export (or allowed profile .env assignment) runs native terminal commands outside the validated handoff directory. The instruction overlay still claims the handoff directory. FR-6 specifically requires guarding terminal redirects and preserving actual cwd. Direction: validate or reconstruct the known effective terminal cwd channel consistently across handoff and dotenv, allowing genuinely compatible values; do not ban ordinary env generally.

## Architectural concerns (HIGH / MEDIUM)

**R4 — HIGH: the promised native skill union is checked only when a selected SKILL exists, and only partially then.** `packages/sandbox/src/hermes-runtime-adapter.ts:33–36,44–54,71–76`. With no source or a passive Markdown source, the function returns before examining recipe-created profile skills. Such a recipe can introduce >1000 entries, symlinks, nested markers or two skills with the same semantic name and still pass preparation/task admission. With a selected skill present, recipe names are only compared against selected names, never added to a union set, so recipe-versus-recipe collisions pass. Selected subtree files are copied wholesale without refusing unselected nested SKILL markers. Shared archive inspection enforces paths/bytes but not these native semantic constraints. Native `tools/skills_tool.py:205–239,471–505` discovers the profile catalog and reports same-tier name collisions, so this yields admitted but ambiguous/unbounded native content. Both `HarnessValidationService:280–286` and `SandboxManager:417` call this same incomplete boundary. Direction: perform one unconditional supported-root inventory/semantic union check, then stage selected files; validate all participating markers and the combined budget in both callers.

**R5 — MEDIUM: managed configuration is not evaluated as the effective overlay.** `packages/sandbox/src/hermes-profile-guard.ts:28–38,61,88–99`. A valid managed overlay `agent: {system_prompt: 'managed recipe guidance'}` passes, but the returned prompt still comes solely from the profile. `SandboxManager:444` injects that result through `HERMES_EPHEMERAL_SYSTEM_PROMPT`, which native `cli_init_mixin.py:255` prioritizes over the merged native prompt; accepted managed instructions are silently lost. Conversely a benign managed overlay `terminal: {timeout: 30}` is refused because the partial validator still requires `backend: local` within that partial document. Native configuration merges the overlay with the profile. Direction: validate the actual effective protected values and compose the effective supported prompt, or give a precise incompatibility refusal for unsupported prompt sources. Preserve benign partial settings. FR-5/6 and TASK-2/3 apply.

## Anti-pattern violations

No additional finding beyond the concrete boundary issues above.

## Type / contract issues

**R1 — HIGH: generated Python is syntactically invalid on every real guard invocation.** `packages/sandbox/src/hermes-profile-guard.ts:80`. `print('\n'.join(...))` appears inside a normal TypeScript template literal. JavaScript converts that escape to a literal newline inside the Python single-quoted string, producing an unterminated string literal. `guardHermesProfile` therefore fails before FM even for an untouched generated profile. Actual consumers are `SandboxManager:433` for every Hermes probe/task and `HarnessValidationService:285` for preparation checks. Direction: preserve the Python escape correctly (or emit a JSON inventory) and exercise the generated command through a mapped local filesystem fixture. This is a fix-delta regression introduced while relaxing the preliminary guard.

## Edge-case sweep

The source-less/Markdown recipe, recipe-versus-recipe duplicates, nested markers, and partial managed overlays are real omitted cases (R4/R5). Shared manager retains its existing absolute deadline, before-dispatch cancellation, late-create identity persistence and bounded cleanup flow; no new lifecycle defect identified in the Hermes routing delta. V7 schema is strict and checks purpose/material/nonce; production decoding occurs upstream. Absence of duplicated purpose checks in the manager is not separately raised as a vulnerability.

**R6 — MEDIUM: final native answer is silently cut to 10,000 characters.** `packages/sandbox/src/hermes-event-parser.ts:6,39` applies `limited()` to terminal `result.text`. Native `stream_json.py:86–90` emits the complete final response; a valid answer between 10,001 characters and the admitted outer-frame bound loses its tail. `SandboxManager:244,497` uses that shortened result for the durable completion event, and `apps/web/src/components/task-event-item.tsx:42–44` presents it as the completed answer with no truncation indication. Direction: preserve the bounded terminal text or explicitly signal intentional presentation truncation. Keep raw malformed/truncated tool output honest as well; do not infer a missing nested exit status. FR-7 requires faithful normalization. This is separate from the agreed absence of a model output-token cap.

## Test quality

Guard tests mock `commands.run` as unconditional exit zero with a prebuilt inventory; manager tests also return zero for unrecognized commands. Those seams hide R1. Existing filesystem staging test actually executes its generated scan, but covers only selected-versus-selected duplicate names. Add causal generated-guard execution and recipe-only/union cases with canonical owned temp mappings. Parser tests cover optional/absent IDs and terminal errors locally, but do not cover the long final result or all planned Unicode/interleaved/truncation cases. New manager tests do not establish native FM behavior or real cancellation/404.

## Process / done-ness gaps

Plan conformance within this runner review:

| Plan task | Assessment |
| --- | --- |
| TASK-1 / FR-3 | Explicit strict V7, neutral execution material and no Claude execution plan implemented. API identity/default/owner matrix belongs to the companion review. |
| TASK-2 / FR-4,6 | Keyless helper and existing configurator reuse implemented; guard diverges through R1/R2/R3/R5. No image rewrite or new output cap found. |
| TASK-3 / FR-5,6,8 | Native prompt injection, selected byte copying, cwd-aware source pointers and leaf web denial implemented; complete union and effective native instructions diverge through R4/R5. |
| TASK-4 / FR-2,7 | Explicit manager/parser dispatch, optional IDs, recovered tool errors, final native+CLI checks and exact artifact check implemented; real invocation blocked by R1, answer fidelity affected by R6. Shared cancellation/deadline/cleanup reused. |
| TASK-5 / FR-9 | UI/API acceptance is companion/root scope. Runner shared UI completion consumer traced for R6; no invented ID pairing introduced. |
| TASK-6 / NFR-2 | NOT complete: findings require repair and exact-source re-review; root local failures and actual Hermes live personal/source/reference/download/cancel/404 gates remain separate. |

## Production safety

Shared helper bytes changed. Root must refresh all affected observed helper assets/readiness truthfully, as already required by the accepted plan. S4c permission setup, S5a relay restriction to V4 and existing key timing/lifecycle remain structurally unchanged in the inspected delta; this is not a replacement for root regression gates.

## Suggestions only (LOW)

None.

## Skipped checks (transparency)

No test execution or runtime reproduction performed under reviewer instructions; R1 follows directly from TypeScript string decoding and Python syntax. No provider/live calls, deployment changes, credential inspection or guest provenance attestation. Full API/DB/UI authority review is delegated to the companion reviewer. This review covers all sandbox/shared changed production files and their new/changed tests, existing source staging/helper/launcher consumers, validation integration and the specified source-bound native behavior. No source GO or live acceptance is granted.
