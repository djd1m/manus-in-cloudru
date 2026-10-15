# Hermes PATH repair round2 — API/caller review

Exact candidate `96433a9041c01ec71ad066f5d8cd1f095da0ab67`, parent `883760228f4aef1c6743849fd2aa1f48527d6ac5`. Read all four changed files, actual API factory and manager/preparation callers, existing executable/runner environment restoration and installed E2B SDK source. Applied code-critic fix-delta audit and project recall. No tests, runtime/provider/network calls or product edits.

**Changes required: one shared HIGH/P1 native-context finding, coordinated with the guard reviewer.** Prior883 API integration conclusions remain valid; the new SDK environment delivery path below is new surface.

## God-object growth (BLOCKING)

None.

## Security violations (BLOCKING / HIGH)

No new credential/ownership issue found. Handoff env is the validated secretless preparation environment. Existing guard and cleanup boundaries remain.

## Architectural concerns (HIGH / MEDIUM)

**P2-CONTEXT — HIGH/P1 (shared finding): premature init-file discovery runs outside the actual native environment.** `packages/sandbox/src/hermes-profile-guard.ts:35–38` calls `commands.run` with `{ envs: handoffEnv }`. This is type-correct, and `apps/api/src/services/e2b-factory.ts:59–62` forwards it unchanged. However the installed SDK (`node_modules/e2b/dist/index.js:4504–4511`) starts `/bin/bash -l -c` with those environment variables. Login initialization can overwrite them before the Python `expandvars` inventory runs. Both existing `observeHermesExecutable` and `hermesArgv` deliberately apply `/usr/bin/env -- <captured entries>` inside the command after that outer login. The new inventory does not.

Concrete supported flow: a recipe uses a login init file that assigns `INIT_ROOT=/workspace/old`, then exports `INIT_ROOT=/workspace/selected` for its handoff, with configured `shell_init_files: ['$INIT_ROOT/extra.sh']`. Actual Hermes starts with the captured selected value restored by its runner. Inventory instead runs after the outer login assignment, tests the old path and can silently remove the selected init file from the configuration because it is missing there, or retain the raw name based on a different file. This changes admitted startup behavior rather than preserving the selected sequence. This boundary is the same class as the already diagnosed login PATH overwrite, and it affects ordinary supported exported env, not just a hypothetical hostile input.

Coordinated minimal direction: remove premature guest expansion/`isfile` filtering. Preserve the bounded raw explicit/default candidate sequence, append the managed hook last, and let the actual native resolver expand and skip paths at its real boundary. The guard reviewer identified native loaded-environment/HERMES_HOME differences in the same operation; reconstructing only SDK handoff env would not fix that full defect class. Do not introduce environment replay or a new context schema. Retain one shared P1 finding in the combined brief, with this SDK trace as additional caller evidence.

## Anti-pattern violations

No separate finding.

## Type / contract issues

`envs: Record<string,string>` is supported by `E2BSandbox.commands.run` and the installed SDK; this is not an option-name/type bug. The helper sets cwd with Python `os.chdir(cwd)` rather than passing an unsupported cwd option through the narrowed local interface, so cwd delivery itself is explicit and sound. API/manager callers continue to supply the original captured env/cwd without mutation.

## Edge-case sweep

The new inventory remains bounded by the original deadline; failure propagates through existing service/manager cleanup, before FM command dispatch. Prior hook verification after runner writes remains intact. No snapshot/default/FM-generation/asset identity code changes in this round. Native default-list/empty-list/auto-source/path expansion policy is owned by the independent guard reviewer; this finding addresses the actual SDK delivery boundary only.

## Test quality

API and manager fixture updates return the new inventory shape without dropping prior hook bytes, mutation refusal or cleanup assertions. The expanded real-filesystem test applies `options.envs` to a local `/bin/bash -c` process (`hermes-profile-guard.test.ts`, new parameterized fixture), which validates expansion with a supplied environment but omits the SDK's `-l` behavior. It cannot detect P2-CONTEXT. The test's manually sourced `--noprofile --norc` execution remains useful for ordered init effects; it is not an SDK-login proof.

## Process / done-ness gaps

No aggregate GO or live acceptance is inferred. Root local gates and the other Astra native-semantics review remain independent. Earlier strict no-repair failure is retained; keyless diagnostics do not constitute final product native acceptance.

## Production safety

No new deployment, provider, image or rate-limit change. The suggested correction removes premature resolution and needs no new architecture or provider operation.

## Suggestions only (LOW)

None.

## Open questions for the parent

None requiring owner clarification.

## Skipped checks (transparency)

Read-only source review; no tests/lint/build/runtime/provider/network execution. Only this report was written in the main repository. Native init semantics are separately reviewed; the shared P2-CONTEXT finding must be deduplicated with that review, not counted twice.
