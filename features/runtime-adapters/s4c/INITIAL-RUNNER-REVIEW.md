# S4c initial runner/profile/parser review

**NO-GO — bounded corrections required.** Exact complete snapshot `28c3c988-dfcd-5da6-acfd-fdeedfbf7a8a`, base54c314,47 files including untracked source in `/tmp/cloudru-manus-s4c-review`. Autopilot is validating; this is not a final delivered-commit verdict. Static code-critic review against S4c requirements/plan, pinned native source and cold-config receipt. API/DB/UI reviewed separately. No product edits, tests, provider requests or VM actions performed here.

## O-R1 HIGH — higher-precedence Linux managed config is not guarded

`packages/sandbox/src/opencode-profile-guard.ts:57–84` enumerates home and workspace files but omits `/etc/opencode/opencode.json` and `.jsonc`. Pinned OpenCode config loader reads ConfigManaged.managedConfigDir() after global/custom/project/config-content and merges those files; on Linux that directory is `/etc/opencode` (see cached pinned config.ts528–535 and config/managed.ts). A supported image/recipe can leave a nonempty managed file overriding cloudru_fm URL/auth/output budget or webfetch permission while this guard accepts the lower-priority generated profile. This is a missed known native layer, not a hypothetical hostile endpoint or demand for secret isolation from activated code.

Inspect/validate or explicitly refuse conflicting settings in that known layer before FM in both validation and task paths. Include its type/size/link safeguards and controlled fixture root mapping. Add a causal higher-priority provider/web-policy override case; current project-only tests cannot catch it. Preserve harmless supported content and existing managed provider config, no global directory freeze.

## O-R2 HIGH — native skill-name collisions with recipe content are admitted

`opencode-runtime-adapter.ts:59–71` checks existing recipe markers only for presence/type; lines124–155 parse metadata and check duplicates only among newly selected entries. Therefore recipe skill directory `recipe/SKILL.md` with name:selected and selected source under a different revision directory with the same name both pass union validation. Pinned [native skill loader](https://github.com/anomalyco/opencode/blob/53d1eabb61e21162157817bf677da0a4ad3332e3/packages/opencode/src/skill/index.ts)124–142 warns on a duplicate and overwrites `state.skills[name]`. Directory exclusivity does not prevent one admitted skill from shadowing the other.

Validate the bounded discovered native marker metadata and semantic name union, including recipe-versus-selected and recipe-versus-recipe, before staging/dispatch. Preserve distinct-name multiskill support and reference bytes; do not return to a one-skill quota. Account for any nested SKILL.md files native glob discovery will see rather than treating every descendant as inert reference content. Test same-name/different-directory refusal and distinct-name coexistence in actual filesystem fixtures and both shared callers. Current selected-vs-selected test is meaningful but incomplete.

## O-R3 HIGH — AGENTS preflight breaks valid quoted cwd and validation/task parity

`packages/sandbox/src/sandbox-manager.ts:402–406` interpolates instructionPath directly inside shell single quotes. A valid admitted recipe cwd such as `/workspace/O'Brien` produces invalid shell syntax; other special-character paths can alter the check command. Prior staging/observer/argv code already uses correct quote helpers, but this new check does not. Source preparation accepts the same cwd because validation never runs this instruction preflight. Similarly a recipe-created symlink/oversized AGENTS.md passes preparation and fails only in task execution.

Use the existing safe literal-quoting convention and apply the same bounded instruction-file admissibility check to validation and execution before admitting preparation PASS. Preserve existing safe AGENTS bytes before appending the managed selected instructions; no source/overlay rewrite. Regression: apostrophe/space cwd succeeds through the actual manager path, while bad file type/size is refused consistently before FM. This is an argument-handling/parity fix, not a sandbox isolation claim against owner-authored recipe code.

## O-R4 HIGH — newly added dependency URLs are private-registry-only

`package-lock.json:5463,9743` adds jsonc-parser3.3.1 and yaml2.8.1 tarballs under pkg.sbercloud.tech/artifactory. This repeats the already corrected S4b/S5 public-dependency portability regression. `packages/sandbox/package.json` also uses caret ranges for the newly selected parser dependencies rather than the explicit pinned native-format parser choice.

Use verified public-registry URLs with unchanged verified integrity and explicit reviewed direct versions for these new parser dependencies; clean-install/build is root's gate. Do not rewrite unrelated inherited lock entries or infer success from local cache. This reviewer did not call the registry or run install.

## O-R5 MEDIUM — new real-filesystem fixtures repeat the macOS temp alias defect

`packages/sandbox/src/__tests__/opencode-profile-guard.test.ts:24–36` passes raw mkdtemp(tmpdir()) as workspace and expects the same raw cwd after the helper resolves it. `opencode-runtime-adapter.test.ts:63–70` compares pwd-P against the same uncanonicalized temporary pathname. On this project's macOS host `/var/...` and `/private/var/...` can refer to the same directory; the helper containment check or shell assertion fails before testing the claimed handoff behavior.

Canonicalize the owned temporary root once, as the existing corrected S3/Codex fixtures do; preserve all assertions and finally cleanup. No host /workspace, sudo, production-path weakening or test skip. Root owns execution of these tests; this review identifies the static portability mechanism, not an invented observed result.

## O-R6 MEDIUM — native singular skill root is enumerated but always refused

`opencode-runtime-adapter.ts:52` requires an active root to end in `/skills`, while discoveryRoots explicitly includes the native `/skill` aliases. Pinned discovery scans both `{skill,skills}/**/SKILL.md`; the accepted AUTOPILOT describes the native skill(s) path. A single valid recipe root `.opencode/skill` therefore fails without a second root, unsafe path or collision.

Treat the source-proven singular and plural roots consistently in the supported-root check (while still refusing two active roots), or have root explicitly narrow the supported contract before claiming this format works. This is one existing native alias, not arbitrary plugin support. Add a positive single singular-root source+recipe union case and retain two-root refusal.

## Confirmed behavior and test limits

- Native profile explicitly binds selected M2.5/context196608/output32000 service budget, fixed cloudru_fm/@ai-sdk/openai-compatible/FM placeholder, managed bash and native web deny. Python adds OpenCode support to the shared keyless helper; host/Python protect OPENCODE_ and relevant XDG fields. This does not yet compensate for O-R1's missed file layer.
- Compatibility skill roots are **actually disabled** by validated/reapplied OPENCODE_DISABLE_EXTERNAL_SKILLS=1. They are not a discovery escape just because native staging excludes them; the guard additionally refuses nonempty compatibility roots. No contrary finding is made. Existing default-plugin disable does not claim universal native plugin support.
- Actual validation and task both call shared stageOpenCodeSelectedSkill after preparation and executable identity comparison, then profile guard. Multiselected source/reference staging and combined1000-entry accounting are present; O-R2 concerns semantic collision, not a missing file-byte budget. No new lifecycle/service was introduced.
- Parser follows observed native envelopes: real part.callID, completed+metadata.exit17 as toolError, intermediate tool-calls ignored, final stop accepted only absent prior failure, later top error wins. Manager additionally requires CLI0 and completed state. Pinned run.ts filters emitted part/error events to the root session, so no speculative child-session terminal bug is asserted. Auth failure is conservatively generic; no unsupported revoked401 classification is invented.
- Existing stdout/stderr incremental frame limits are extended to OpenCode; S5 relay applies only to v4 Claude web binding. New explicit v6 authority prevents ordinary dispatch falling through Claude and keeps personal checks keyless before native launch. Shared helper digest changes still require truthful root asset refresh, not automatic acceptance of old checks.
- Parser tests are labelled derived from sanitized receipts, not raw JSONL. Real filesystem/helper tests and two-boundary shell fixture are appropriate directions, subject to the defects above. There is no new manager-level OpenCode terminal/credential-boundary suite covering all planned negative paths; add focused causal cases with the fixes rather than relying on parser helper tests or a browser substitute alone. API/browser coverage gaps are owned by the other reviewer.

The cold-config receipt proves a fresh isolated-XDG debug-config run under deny-all on the observed image, not every recipe/plugin/cache path. No extra provider npm install, image change, public service or stricter post-start user-code secrecy is requested by this review. After bounded repairs, review exact returned delta and run root local gates before the scoped native OpenCode personal/source/recipe/artifact/cancel/404 sequence. This snapshot does not establish S4c acceptance.
