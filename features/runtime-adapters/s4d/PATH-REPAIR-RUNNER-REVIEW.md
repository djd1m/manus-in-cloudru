# Hermes PATH repair independent review — NOT GO

Reviewed the entire seven-file diff from `2ceedf059cab09156962e959cee8807183fa74ac` to exact `883760228f4aef1c6743849fd2aa1f48527d6ac5` in clean detached `/tmp/cloudru-manus-s4d-path-review`. Applied code-critic principles and the conditional PATH brief/actual keyless diagnostic. No tests, product edits, credentials, guest/provider calls or further source research performed. Memory recall completed. This review document is the only write.

## God-object growth (BLOCKING)

None.

## Security violations (BLOCKING / HIGH)

No new concrete credential/security finding. Generated hook contains only a single safely quoted PATH export; it does not replay ordinary environment wholesale or export FM/model/provider credentials. Both hook and config are checked as regular files without group/world write permissions. Existing target refusal prevents replacing an existing hook/link. Original profile/model/provider/tool/discovery guards remain, and effective managed config is revalidated. Managed shell-init override is explicitly refused rather than silently winning over the final hook; this is within the brief's permitted precise incompatibility path.

## Architectural concerns (HIGH / MEDIUM)

**P1 — HIGH: hook installation replaces native initialization semantics with a hardcoded subset.** `packages/sandbox/src/hermes-profile-guard.ts:12,20–24,159–165`. The new helper defaults to only `/home/user/.profile` and `/home/user/.bashrc`, ignores effective `terminal.auto_source_bashrc`, treats an empty explicit list as no ordinary initialization, and rejects native-supported `~`/environment-expanded init paths. Installed/pinned `tools/environments/local.py:776–818` resolves a nonempty explicit list, otherwise applies `.profile`, `.bash_profile`, `.bashrc` only when `auto_source_bashrc` is true, expands `~`/environment variables and filters missing files while preserving order. A recipe using `auto_source_bashrc:false` now unexpectedly runs ordinary init files; `shell_init_files:[]` loses native default initialization; a recipe-provided `.bash_profile` is omitted from the explicit post-login sequence; `['~/custom-init.sh']` is rejected instead of preserving its initialization. This affects both preparation and every fresh task because both call the mutating guard. It violates the brief's explicit requirement to preserve effective ordinary initialization before appending PATH restoration. It is not a hypothetical hostile-environment issue.

Minimal direction: derive the ordinary sequence using the actual supported native resolution semantics, including effective auto-source setting, empty-list fallback, expansions/existence and order, then append only the managed hook last. Keep the precise refusal for an uncomposable operator-managed shell-init override; do not weaken provider/profile guards or introduce a general environment framework. Add causal cases for opt-out, empty/default behavior with `.bash_profile`, and an explicit expanded/quoted path; retain the existing PATH-only and predispatch tamper cases.

This is the complete finding list for the seven-file delta. No other concrete blocker was identified.

## Anti-pattern violations

No additional finding. No native monkeypatch, image change, dependency installation, model-prompt repair or full-environment replay was introduced.

## Type / contract issues

Generated Python uses valid template-string construction; no recurrence of the earlier newline syntax issue found. Shell quoting correctly protects apostrophes and shell metacharacters in the PATH export. Inputs and serialized profile remain bounded. No new snapshot schema, parser, runtime enum or provider/output policy change is present.

## Edge-case sweep

Both actual consumers were traced: HarnessValidationService calls the common guard with `result.env` and then verifies the installed hook; SandboxManager installs through the same guard and re-verifies after runner write/chmod, immediately before native dispatch. Cancellation/deadline checking remains on the actual dispatch closure. Changed hook bytes, changed managed authority, symlink/nonregular target and hook not last are refused. The new verification does not introduce a success fallback. Native original-init edge cases are P1.

## Test quality

Read all changed tests. The filesystem fixture uses canonical owned temp paths, real generated profile/hook bytes and real shell execution; it covers apostrophe PATH quoting, ordinary init before managed PATH, ordinary env survival, changed hook and changed model. The manager test changes the hook at runner write and checks native dispatch is refused. The service test uses the real guard and confirms managed-overlay conflict failure/cleanup. These are meaningful regressions, not success mocks at the authority decision.

However, tests encode the same two-file hardcoded default and only exercise explicit absolute init lists, so they miss P1. The real keyless diagnostic proved the candidate with the actual resolved init list; that cannot justify substituting its observed two entries as a universal native default. No test was executed by this reviewer.

## Process / done-ness gaps

| Brief condition | Assessment |
| --- | --- |
| Source-supported shell_init_files hook, managed last | Implemented, but ordinary sequence derivation diverges (P1). |
| PATH-only restoration; no native secret-filter bypass | Implemented. |
| Same preparation/task behavior and final launch recheck | Implemented in both actual callers. |
| Effective managed overlay cannot silently win | Implemented precise refusal. |
| Preserve instruction/source/skill behavior and fixed lifecycle | No changes to these paths. |
| Causal profile/handoff/quoting tests | Added; required native initialization variants missing (P1). |
| Actual full application acceptance without repair | Still pending; prior FAILED receipts remain failed. |

## Production safety

Preparation helper bytes, runtime adapter/parser constants and authority schemas are unchanged in this diff. No earlier receipt is rewritten and no readiness is seeded. Existing QA readiness establishes its recorded probe only, not successful application behavior on the repaired code; root must bind final returned source and decide any required rechecks/extra acceptance allowance separately. No new mandatory source-parity gate or undocumented identity invalidation rule is imposed by this review.

## Suggestions only (LOW)

None.

## Skipped checks (transparency)

No test/typecheck/lint execution, live E2B/model calls or deployment actions. Root/ops targeted gate receipts are independent evidence. No full CLI acceptance is granted. After P1 repair, re-review the complete fix delta and actual native sequence behavior before root's bounded application acceptance.
