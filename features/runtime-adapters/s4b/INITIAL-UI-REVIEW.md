# S4b initial frontend / API-backed browser review

Snapshot `e0877ce8-8656-58af-81e8-e313916c80a5`, applied uncommitted over484801c in `/tmp/cloudru-manus-s4b-review`. **CHANGES REQUIRED for scoped UI/runtime-selection correctness.** Static code-critic review with project recall; no source edits, tests, DB/browser/provider calls or operational mutations. This is not product acceptance or a final-commit verdict.

## God-object growth (BLOCKING)

No threshold violation in inspected UI modules. Backend growth belongs to sibling review.

## Security violations (BLOCKING / HIGH)

No new client-side authorization bypass established; backend readiness/ownership remains authoritative. The Codex browser gate uses synthetic credentials and an injected sandbox, not real secrets. Separate real-provider diagnostics must retain the accepted no-trace boundary.

## Architectural concerns (HIGH / MEDIUM)

**B-UI1 — HIGH: updating a runtime default does not update its owning UI state.** `apps/web/src/components/runtime-settings-a.tsx:59–62,73–77,83`: changeDefault only reloads harnesses/runtimes. codexPersonal.defaultHarnessId is held by the separate personal panel, which polls only pending checks and receives no refresh token for default writes. Counterexample: ready Codex starts with null default; user clicks “Codex по умолчанию” on a compatible harness. API saves it, but the “Сделать Codex общей средой” action remains absent because codexPersonal still has null; the same default button remains visible until a manual panel refresh. Refresh the authoritative runtime defaults together with the successful preference mutation while preserving readiness/check identity and drafts. Add an existing-card first-default→global-switch UI test without incidental reload/mutations.

**B-UI2 — HIGH: default controls still collapse Claude's per-runtime choice into global preference.** `runtime-settings-a.tsx:59,81–87`: plain “По умолчанию” always submits runtimeClaude/makeGlobaltrue and hides according to global harnessId. Codex has a separate makeGlobalfalse action, Claude does not. When global Codex uses harnessB and inactive Claude uses harnessA, there is no equivalent action to change only Claude's default; selecting “По умолчанию” switches the global engine. A harness equal to globalCodexB also hides the Claude assignment button, and inactive Claude defaults are omitted from the recipe-editor isDefault guard. Scope labels/visibility/default-protection to each actual runtime setting, and provide explicit global switching separately. Backend conflicts are not a substitute for displaying the correct editable/default state.

**B-UI3 — HIGH: source-card task action loses the runtime identity.** `runtime-settings-a.tsx:84` emits an unqualified `?harnessRevisionId=` link only when Claude is ready and Claude preparation is eligible. `task-create-dialog.tsx:87–96` consumes it using the **global** runtime, while validating the source with Claude preparation eligibility. Counterexamples: an account with only readyCodex cannot use a source card's task action at all; with globalCodex and a Claude-only prepared recipe, the displayed Claude-gated link becomes a Codex selection that was never Codex-eligible and fails admission. Carry an explicit runtime+revision pair from a runtime-aware card action; resolve compatibility for that same pair and preserve defaults. Do not repair it by silently falling back or changing global runtime.

## Anti-pattern violations

No generic-framework or provider-retry finding. Personal panels retain runtime-specific labels and guarded request IDs from S4a; changing runtimeId invalidates the panel reload callback/effect correctly. The cross-runtime defects are in material/default/editor consumers, not justification to duplicate the readiness service.

## Type / contract issues

**B-UI4 — HIGH: recipe history/poll/actions are not fenced to the selected runtime.** `runtime-settings-a.tsx:87` passes only h.preparation.validation.id; `harness-recipe-editor.tsx:29–51,70,80–89` switches runtimeId, clears job, then falls back to that same validationId. The effect depends on job.id/validationId, not runtime; status has no actual runtime label. Selecting Codex after a Claude validation can therefore show Claude success/running state under the Codex selector and route cancel/retry-cleanup to the Claude job. A fresh reload cannot recover Codex's history through a Codex-specific ID because it was never passed. Bind selected runtime to the corresponding validation summary/ID and fence late reads/actions by runtime+job, preserving dirty recipe text. The sibling API finding about mixed runtime summaries is separate: this client defect remains even if those summaries are corrected.

**B-UI5 — MEDIUM: Codex default action offers known-ineligible executable sources.** `runtime-settings-a.tsx:83` disables Codex default only for a recipe whose Codex preparation is not eligible. For an imported preparation_required source **without** recipe, the action is enabled whenever Codex is ready, although `harness-library.ts:setDefault` rejects that source. Claude and task picker already account for that case. Use the same runtime/material eligibility predicate for every default/task entrypoint and show the preparation reason instead of offering an action guaranteed409.

## Edge-case sweep

**B-UI6 — MEDIUM: failed readiness refresh leaves selectable stale runtime states.** `task-create-dialog.tsx:44–61,135` adds personalStates as the picker inventory but the catch branch clears only personal, not personalStates. After a refresh failure, old ready runtime options remain; changing selected runtime invokes the effect and repopulates personal from that stale array, re-enabling submit. Submit rechecks server readiness, so this is a misleading/repeated-failure flow rather than an authorization bypass. Clear or explicitly mark the inventory unavailable on failed current read, keeping typed text/selection for retry without presenting stale options as currently ready.

Existing FM revision invalidation and panel request-generation fences are retained. Composer's initial/visibility/submit personal fetches still use the shared guarded method; this review does not reopen the previously fixed old-read-overwrites-submit defect. Manual instruction/recipe dirty fields are not intentionally cleared by polling, but runtime-specific recipe history needs B-UI4's fix without remounting the editor.

The picker otherwise combines runtime+revision option values and filters ready runtime IDs; no explicit automatic Claude fallback found. Its empty/default option can still display an unavailable global runtime even when only another runtime is ready; ensure the repaired UI distinguishes unavailable default from an eligible explicit override rather than mislabelling readiness. Task detail now uses runtime/material names for v5 and keeps legacy paths readable at static inspection.

## Test quality

**B-UI7 — HIGH coverage gap for the newly introduced two-runtime UI.** No new/updated component tests exercise the new default lifecycle, two-runtime source links, recipe history switching or error inventory; existing picker tests still use the former revision-only change values via the backward-compatible parsing branch. `e2e/codex-runtime.spec.ts` covers only enable/check→import→explicit picker→task and never sets a Codex default, switches global/default runtime, uses a source-card runtime link, validates a Codex recipe, switches validation history, retries a failed readiness read or checks default isolation. These are precisely the concrete broken flows above. Add causal component/API-backed browser cases for them; do not rely on paid live probes to discover client identity mistakes.

The explicit `test:e2e:codex` gate is genuinely real API-backed: it inherits the isolated local fixture server, drives HTTP/UI state without route-level fake-ready responses, creates a personal probe and task, checks snapshotv5/runtimeCodex/material revision and exact downloaded bytes, then uses the shared guarded owned-QA cleanup. The fixture requires keyless create, correct credential phase, managed fixed probe script/no artifact preseed and staged `.agents/skills` source plus AGENTS.md reference before emitting native-shaped output. These are useful application wiring assertions; they are **not** actual Codex execution/native discovery/TOML enforcement/E2B cleanup proof.

The current fixture source is a simple marker-bearing SKILL.md and output is fixture-generated. The test title's “native source” is bounded to expected staging/path checks, not native client consumption. It does not include sibling reference bytes, recipe behavior or cancellation. Root's approved live plan retains those independent gates. There is no need to add provider calls to the local suite.

## Process / done-ness gaps

Snapshot is uncommitted and service validation was still in progress at handoff. Root owns actual build/test results and final returned SHA. Independent API reviewer owns summary filtering/read-side defaults/readiness authority; runner reviewer owns native config/parser/lifecycle. No passing counts are inferred from code presence or fixture mode live.

## Production safety

No operations or real secrets used. Do not activate the Codex UI as complete until the runtime/default/material mismatches and their tests are corrected. Preserve S3/S4a mandatory gates, and keep separate live acceptance/observed-asset limits.

## Suggestions only (LOW)

The existing A layout is reused without a new wizard. The added per-runtime choices need concise explicit labels, not more infrastructure detail; no broad aesthetic redesign requested. Rendered mobile/focus/overflow not evaluated in this static pass.

## Skipped checks

No tests/typecheck/build/browser/DB/provider/VM actions by instruction. No source edits. Exact backend authority/config security and parser internals are sibling scope; selected backend DTO/guard reads here only traced UI consumers. This report does not accept full S4 or S5.

## R2 delta — snapshot1b34d3c1, before the repair brief

Compared actual files in `/tmp/cloudru-manus-s4b-round2-review` with unchanged e087 worktree; no execution. **Still CHANGES REQUIRED, but do not redo the corrected task-link identity.**

| Original finding | R2 status |
| --- | --- |
| UI1 stale per-runtime default after write | Remains: changeDefault still reloads library only, personal defaultHarnessId remains stale |
| UI2 Claude/global default asymmetry | Remains: existing default controls/visibility still globally coupled for Claude |
| UI3 source-card runtime lost | Fixed at this narrow static boundary: both links now carry explicit runtimeId+revision; composer checks the corresponding preparation eligibility and keeps the linked runtime rather than global runtime. Added component tests cover Claude-ready/Codex-global and Codex-ineligible recipe links. Preserve these semantics/tests in compact-A repair |
| UI4 recipe runtime/history binding | Reworked/partial: HarnessRecipeEditor is reverted to Claude-only S4a, **but Codex preparation was not removed**—new local CodexRecipeValidation in runtime-settings-a.tsx lines11–51 supplies Codex start/poll/cancel/cleanup and gets h.codexPreparation.validation.id. This removes the original selector→Claude-ID fallback mechanism, while duplicating the validation UI rather than implementing accepted context. API stale-summary finding still applies independently |
| UI5 executable Codex default eligibility | Remains: Codex default button still only tests recipe eligibility, not preparation_required source without recipe |
| UI6 stale inventory after read failure | Remains: composer catch still clears personal but retains personalStates |
| UI7 causal two-runtime coverage | Partly improved by the two explicit-link component cases. e2e/codex-runtime.spec.ts is byte-identical; default/global, recipe/history/reload/cancel and failed-read flows remain uncovered |

R2's duplicated CodexRecipeValidation always exposes another per-card control panel and raw English status enums. It also has no access to the existing editor's dirty draft state: after changing unsaved commands, Codex “syntax/check” remains enabled and validates the persisted old recipe, whereas Claude controls correctly refuse dirty input. This is a concrete reason to reuse one runtime-context-driven editor/validation surface, not retain two independent controls or revert Codex functionality entirely.

Bounded latest-snapshot repair: keep explicit runtime/revision links and their tests; consolidate both existing validation paths under the approved single library runtime-context selector, shared compatibility/default refresh and runtime/job fences, with common dirty/busy/cleanup behavior. Do not add further per-runtime buttons. No plan restart or new architecture is needed; prior unresolved UI1/2/5/6 and remaining UI7 coverage still drive the corrective brief.
