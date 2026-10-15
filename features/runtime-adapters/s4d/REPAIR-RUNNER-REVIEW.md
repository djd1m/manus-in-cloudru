# S4d repair runner review — NOT GO

Exact reviewed repair: `c04329298a3f8f7b403771017f8dac06b6f69f60`, parent `7c95a4b5b25609503d1ed11c577efec610fef975`. Reviewed immutable Git objects while ops transitioned the review worktree. All 12 changed files read; detailed scope is runner/guard/staging/parser and actual manager plus preparation-validation consumers. Companion reviewer owns detailed DB/browser assertions. No tests, product edits, network/provider calls or live acceptance performed. This review document is the only write. Memory recall completed. Shared preparation helper is unchanged in this repair.

## God-object growth (BLOCKING)

None introduced.

## Security violations (BLOCKING / HIGH)

Original R2 fallback-provider bypass is closed for the identified native `fallback_providers` route in both profile and managed effective configuration. Explicit unsupported `context.engine` and `memory.provider` selectors receive precise refusals while absent/default selectors and unrelated settings remain allowed. No speculative auxiliary-provider finding is added.

Original R3 task-dispatch cwd redirect is closed: SandboxManager passes `handoff.env`, the guard checks its `TERMINAL_CWD`, checks ambient native environment and checks the known profile/managed dotenv assignments. The explicit protected `terminal.backend: local` continues to override `TERMINAL_ENV` through the native bridge; no additional backend bypass is claimed. Preparation validation is still inconsistent, as F1 below explains.

## Architectural concerns (HIGH / MEDIUM)

**F1 — MEDIUM: preparation validation omits the newly required handoff environment.** `apps/api/src/services/harness-validation.ts:285–286` still calls `guardHermesProfile` without `result.env`; `packages/sandbox/src/sandbox-manager.ts:433` now supplies it. A recipe `export TERMINAL_CWD=/tmp` is permitted by the unchanged preparation helper and returned in `result.env`. That export belongs to the recipe child shell, so it does not mutate the ambient environment of the later SDK guard command; the new Python `os.environ` check cannot substitute for passing it. Preparation therefore can report success and admit the recipe, while a fresh task rejects the same recipe before FM. The dangerous task dispatch is fixed, so this is a validation/task contract defect rather than a continuing terminal escape. Direction: pass the actual handoff environment in the preparation caller and add a service-level regression proving failed validation for that recipe, with compatible cwd/ordinary env still accepted. FR-5/6 and TASK-3 require the same checks in validation and fresh execution.

**F2 — MEDIUM: new inventory path restriction rejects benign recipe skill directories.** `packages/sandbox/src/hermes-runtime-adapter.ts:74` requires every directory component of an existing marker path to match `[A-Za-z0-9_.-]+`. An owner recipe placing a valid named skill at `$HERMES_HOME/skills/O'Brien/SKILL.md` or `skills/my skill/SKILL.md` now fails `Invalid Hermes skill inventory`. Native catalog traversal uses filesystem paths (`tools/skills_tool.py:205–219`) and supports those names; the semantic frontmatter name can remain an ordinary slug. Shared source-path checks permit spaces/apostrophes, and AUTOPILOT specifically requires quoted cwd and marker/reference paths. This new directory-name restriction is unrelated to confinement, link/type checks or semantic name collisions. Direction: validate safe relative path components independently of semantic names; retain the existing bounded no-link scan and reject traversal/control/unsafe paths, without banning spaces or apostrophes. Add an actual filesystem recipe-union case using such a directory.

## Anti-pattern violations

No additional finding.

## Type / contract issues

R1 production failure is closed: generated Python now uses `chr(10).join(...)`, avoiding a TypeScript newline escape inside a Python string literal. A causal fixture executes the generated command, but has the portability defect F3 below.

R5 is closed for the reported effective-overlay scenarios: compatible managed partial terminal settings merge with the protected profile; the effective managed `agent.system_prompt` is returned and reaches final native injection. Managed provider entries are merged and the resulting authority checked. Tagged/aliased profile YAML and scalar/array roots are refused. No wholesale profile freeze was reintroduced.

## Edge-case sweep

R4 substantive union defect is closed: native inventory runs even without a source or with passive Markdown; recipe names join a distinct duplicate set, selected-versus-recipe duplicates fail, nested selected and recipe markers fail, and the scan/combined staging count enforce the 1000-entry bound. Both manager user-task and preparation callers invoke the inventory. The added path restriction remains F2. No new native/YAML execution is inferred from parsing descriptive frontmatter; native skill frontmatter uses its own fallback semantics, so this review does not claim generalized parser equivalence.

R6 is closed: terminal `result.text` is preserved inside the existing bounded outer frame. The new long Unicode test checks exact equality; the manager completion and shared UI consumer receive the full terminal text. Intermediate diagnostic/tool display limits are unchanged.

## Test quality

**F3 — MEDIUM: generated-command fixture uses a noncanonical temp root.** `packages/sandbox/src/__tests__/hermes-profile-guard.test.ts:78–89` uses raw `mkdtemp(tmpdir())`, then replaces allowed `/workspace` literals with that raw path. Generated Python canonicalizes cwd using `os.path.realpath`, so symlinked temp roots such as macOS `/var` → `/private/var` (or `/tmp` → `/private/tmp`) compare unequal to the raw allowed root and exit 2. This fails the new healthy fixture for a working product guard and violates the explicit canonical-temp fixture requirement. Direction: canonicalize the owned temp root before path mapping, as the adjacent adapter filesystem tests already do. No host `/workspace` or Linux product guard relaxation is needed. This is a test portability defect; it does not reopen R1 production syntax.

The new guard execution fixture is causal for syntax; new filesystem cases causally cover recipe-only duplicates, nested markers, symlinks and catalog budget; manager tests cover final env forwarding and managed prompt composition. They do not cover the actual HarnessValidationService env argument, which is why F1 escaped. Profile YAML tag/alias refusals remain tested. No test execution was performed by this reviewer.

## Process / done-ness gaps

| Original item | Repair status |
| --- | --- |
| R1 generated Python | Production fixed; causal fixture needs F3 correction. |
| R2 fallback provider authority | Identified route fixed; explicit plugin selectors constrained precisely. |
| R3 terminal cwd | Fresh task fixed; preparation validation still omits handoff env (F1). |
| R4 full skill union | Core cases fixed; new benign-path regression F2. |
| R5 managed instructions/partial settings | Reported scenarios fixed with effective merge and final prompt injection. |
| R6 long final answer | Fixed under existing native frame bound, Unicode equality coverage added. |

Source remains NOT GO pending F1/F2/F3 corrections and exact-source verification. No new architecture, broad environment allowlist, output-token policy or auxiliary-provider research is requested. Root local gates and companion API review remain independent; their results were not assumed here.

## Production safety

No shared-helper delta in this repair; existing root descriptor-refresh obligation from the original implementation remains. Shared cleanup/deadline/cancellation and S4c/S5a paths are untouched by the repair beyond the Hermes guard argument.

## Suggestions only (LOW)

None.

## Skipped checks (transparency)

No test execution, deployment, guest-source attestation or real model/E2B acceptance. Cached native source is expected build-input evidence, not proof of guest parity. Root must establish actual personal-check/source/reference/download/native cancellation/404 separately after source review and local gates.
