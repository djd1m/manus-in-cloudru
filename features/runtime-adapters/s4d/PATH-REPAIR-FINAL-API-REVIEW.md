# Hermes PATH repair final — API/caller source review

**Scoped API/caller source GO for `62d9a9d91d989034816d57c057a50f31b4693cbf`.** Reviewed all four files in the exact delta from `96433a9041c01ec71ad066f5d8cd1f095da0ab67`, using Git objects, the previously read code-critic fix-delta rules and project recall. Shared P2-CONTEXT is closed in this scope. Aggregate native source review, exact final delivery binding, local gates and live acceptance remain separate.

## God-object growth (BLOCKING)

None.

## Security violations (BLOCKING / HIGH)

No new issue. Existing keyless preparation, protected configuration, owner authority and before-FM verification remain unchanged.

## Architectural concerns (HIGH / MEDIUM)

P2-CONTEXT closed: `hermes-profile-guard.ts:27–33` now selects bounded raw explicit/default candidates without issuing an SDK command or expanding/filtering paths. `:170–174` preserves their order and appends the managed PATH hook last. Actual native startup resolves `~`, variables and existence after loading its environment. SDK login, HERMES_HOME and dotenv differences can no longer silently remove a candidate during application-side discovery. No environment reconstruction or parallel resolver was introduced.

## Anti-pattern violations

None added; the premature resolver and its transport dependency were removed.

## Type / contract issues

API service, SandboxManager, verifier signature and runner are unchanged from the previously reviewed integration. Captured env/cwd remains immutable and the hook contains only quoted captured PATH. Raw init candidates stay strings; app bounds and hook count allowance remain explicit. No new SDK options/type boundary exists in this delta.

## Edge-case sweep

Explicit sequences, native default sequence including bash_profile, empty-list fallback and auto-source-disabled behavior remain represented without prefiltering. Unsupported managed init override still refuses. Hook installation/readback and final manager verification after runner writes remain before native credential dispatch. Existing cancellation/deadline/cleanup behavior and runtime/check/default/asset identity semantics are unchanged.

## Test quality

API and manager fixtures remove only the obsolete inventory-command emulation. They retain exact hook-content, supported ordinary-env, managed-overlay refusal and cleanup assertions; the manager still tests hook mutation after runner write and zero native dispatch on refusal. Its default-sequence expectation now includes all three raw native default candidates.

The guard fixture asserts raw candidates survive, including a currently missing path and `$HERMES_HOME`/ordinary dotenv references, and asserts no application-side `isfile`/`expandvars` command occurs. It then models later native resolution and runs the resulting shell sequence to check init effects, PATH restoration and ordinary env. This is local fixture evidence, not execution of the installed native resolver; the independent guard review and eventual root native receipt retain that responsibility. The earlier real-SDK prefilter concern no longer requires a login-emulation fixture because that application operation has been removed entirely.

## Process / done-ness gaps

No remaining concrete API/caller finding. Previous2ceed live strict-no-repair failure remains historical; source GO here does not upgrade it. Root is awaiting final delivery binding and will run exact-source gates separately. No current Hermes activation or final native acceptance is asserted.

## Production safety

No deployment, image, network, provider, rate-limit, snapshot or readiness-generation change in this delta.

## Suggestions only (LOW)

None.

## Open questions for the parent

None requiring owner clarification.

## Skipped checks (transparency)

No tests/lint/build/browser/runtime/provider/network calls or product edits. Only this report was written in the main repository. Native init semantics are independently reviewed by the other Astra reviewer; this is scoped API/caller GO.
