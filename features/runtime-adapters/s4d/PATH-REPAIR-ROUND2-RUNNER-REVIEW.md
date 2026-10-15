# Hermes PATH repair round2 — NOT GO

Reviewed the complete four-file fix delta `883760228f4aef1c6743849fd2aa1f48527d6ac5` → `96433a9041c01ec71ad066f5d8cd1f095da0ab67` in the detached PATH review worktree. The preceding seven-file implementation review supplies unchanged-code coverage. No tests, code edits, credentials, guest/provider calls or further source research performed. Memory recall completed; only this review document was written.

## God-object growth (BLOCKING)

None.

## Security violations (BLOCKING / HIGH)

No new security finding. The hook still exports only safely quoted PATH; no credential/environment replay was added. Current managed-overlay refusal and predispatch file/authority checks remain unchanged.

## Architectural concerns (HIGH / MEDIUM)

**P1 residual — MEDIUM: guest prefilter uses a different expansion environment from native startup and silently drops supported init files.** `packages/sandbox/src/hermes-profile-guard.ts:27–47` now expands and existence-filters paths in a separate SDK command with only `envs: handoffEnv`. That is not the native launch environment. The preparation helper intentionally excludes protected `HERMES_HOME` from the returned handoff; actual `e2b-template/run-agent.py:30–32` loads it from the managed `runtime-env.json` before starting Hermes. A recipe can create `$HERMES_HOME/custom-init.sh` and configure the raw shell-init entry `$HERMES_HOME/custom-init.sh`; the new prefilter sees the variable unresolved, reports no existing file and permanently removes the entry, whereas the actual native resolver would expand and include it. Another directly supported case is an init-directory variable defined in the profile `.env`: the guard permits ordinary dotenv values, but this prefilter does not load them; native startup does before resolving init files. Both validation and fresh task share this wrong prefilter, so they can agree while silently skipping intended initialization.

This is a concrete mismatch between existing callers, not a hypothetical environmental attack. Cached/guest-verified native `local.py:790–807` expands and filters at its own actual runtime boundary. The fix preserves raw entries only *after* deciding which to discard with incomplete context.

Minimal direction: retain the bounded raw candidate list in native order, append the managed PATH hook last, and let the already supported native resolver perform expansion/existence filtering in its actual environment. That avoids rebuilding native dotenv/provider environment or injecting FM/secret values into the preflight. Alternatively use a genuinely equivalent secretless resolution context, but do not silently drop supported entries. Add a causal `$HERMES_HOME` case and ordinary dotenv-supplied path case, not just a handoff variable. Keep PATH-only restoration and final authority verification unchanged.

This is the complete finding list for this four-file repair delta.

## Anti-pattern violations

No additional finding; avoid expanding this repair into an environment-loading framework to address the residual.

## Type / contract issues

The preceding hardcoded-default issues are corrected: native default sequence includes `.bash_profile`, explicit opt-out is honored, empty list falls back, supported raw home/environment syntax is accepted and order retained. Boolean-type refusal is precise rather than silently converting unsupported configuration. Generated Python syntax and ordinary quoting are valid on inspection. The managed hook remains last and is reverified by the existing callers.

## Edge-case sweep

The new real-filesystem cases cover defaults, opt-out, empty-list fallback and `$INIT_ROOT` supplied directly by handoff. They do not cover the actual managed profile environment or dotenv channel; the incomplete environment at that boundary is the residual above. Returning a raw path is correct for native expansion, but prefiltering it in the wrong environment is not. HOME itself continues to come from the guest command context; no separate HOME mismatch is claimed without evidence.

## Test quality

All three changed test files read. Canonical owned temp roots and real generated commands/profile/hook bytes remain; sourcing assertions check order, ordinary sentinel and PATH lookup. The new shell fixtures intentionally disable their own startup files before explicitly sourcing the generated sequence, which isolates that sequence rather than claiming full native behavior. Existing manager and preparation tests still exercise the real common guard with command/SDK boundaries mocked. No test was executed by reviewer.

## Process / done-ness gaps

P1 is substantially repaired but not closed until the expansion-environment mismatch is removed. Both shared callers and predispatch recheck are unchanged from the previous reviewed implementation. Actual full CLI acceptance remains outstanding; earlier failed application receipts are preserved. Root's ongoing local gate results do not substitute for this source-contract finding.

## Production safety

No helper, snapshot schema, adapter/parser constant, provider/output policy or cleanup changes in this delta. No new identity/provenance gate or extra live probe is requested. Preserve existing native initialization semantics by delegation rather than replaying protected environment.

## Suggestions only (LOW)

None.

## Skipped checks (transparency)

No test/typecheck/lint execution, live resource creation, model call, deployment or secret read. Root/ops retain execution ownership. NOT GO applies only to the concrete residual finding above; no broader redesign is requested.
