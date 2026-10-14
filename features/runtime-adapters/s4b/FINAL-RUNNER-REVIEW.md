# S4b delivered MR6 runner review

Actual delivered commit **`40bc1db85b7402d131f49d2b4b3d74c275d136ea`**, inspected in `/tmp/cloudru-manus-s4b-final-review` against the earlier e0877ce8/1b34d3c1 candidates and approved corrective plan. **Verdict: CHANGES REQUIRED — RUN2 remains partially open (stderr); one test portability defect also needs correction.** RUN1, RUN3, RUN4 and RUN5 are corrected in source. This is static review; root executes gates and live acceptance. No application code, tests, provider calls or operational changes were performed by this reviewer.

## God-object growth (BLOCKING)

No scoped finding.

## Security violations (BLOCKING / HIGH)

### S4B-RUN-2 — HIGH, partially open: Codex stderr still bypasses the stream-frame bound

`packages/sandbox/src/sandbox-manager.ts:164-192` applies the new incremental 262144-byte retained-frame check only under `codex && stream === 'stdout'`. Stderr enters the original `pending + chunk`/newline split path at lines 187-192. Multiple stderr chunks without newline therefore keep growing `stderrPending`; one completed oversized stderr line is emitted without a corresponding bound. The approved corrective FR-4/TASK-4 explicitly covers stdout **and stderr**, so the stdout fix does not close RUN2. The new oversized-record tests invoke `onStdout` only and cannot catch this remaining case.

Fix direction: apply a bounded observable framing/truncation policy at actual stderr ingestion as well, before retaining oversized pending text; preserve valid split/Unicode behavior and cleanup. Add multi-chunk unterminated and completed oversize stderr cases through the SDK callback fixture. No new security platform or limitation on ordinary trusted recipe semantics is required.

## Architectural concerns (HIGH / MEDIUM)

**RUN1 closed in source for the supported single-root setup.** `guardCodexSkillRoots` now permits one recipe-installed native skill in one supported user/cwd discovery root, allows empty roots, refuses inactive/extra roots, and detects conflicting automatic source-skill activation. Both preparation validation and actual task execution invoke this policy after the recipe; the previous validation-PASS/task-refusal asymmetry is removed for the admitted recipe-only setup. The actual filesystem scanner fixture checks a real installed skill and refusal of a second skill. This remains a deliberately supported subset, not general native-plugin compatibility.

**RUN3 closed in source.** Selected-skill staging reuses existing nonsymlink directories and creates only missing folders. The harmless `.agents` parent no longer fails merely because mkdir returns EEXIST. The proposed filesystem regression exercises those commands, subject to the test portability issue below.

**RUN5 closed in source.** Executable observation now changes to the actual handoff cwd and restores every validated nonsecret handoff environment assignment through literal `/usr/bin/env --` inside the command, after SDK login. It reuses the adapter's quoting function, absolute Python executable and the same restoration shape as final dispatch. The final recipe observation now receives the whole handoff. A real login-Bash fixture uses relative `bin` plus a controlled executable symlink and asserts the resolved absolute target/hash, replacing the earlier opts.envs-only assumption. The observed default executable and final selected path/hash are compared in validation and task paths. No FM credential enters this observation command.

## Anti-pattern violations

No additional blocking scoped finding.

## Type / contract issues

Managed TOML/gateway/profile checks remain in place with the pinned host parser, regular-file/byte checks and fixed provider/model/credential routing. No guest TOML dependency was introduced. Native profile activation keys remain refused and the fixed Codex argv does not choose an arbitrary profile. Keyless setup, literal PATH/env handoff, selected cwd AGENTS, v5 material, command-only FM, the staged-only probe script and exact artifact requirement remain present. No new concrete provider/config escape was identified in this delta.

The Codex parser retains per-process item correlation/dedup, distinguishes recovered tool/startup diagnostics from turn failure, and the manager still requires completed terminal plus process exit 0. Source/recipe runtime authority and DB/default/UI findings remain separately reviewed.

## Edge-case sweep

Compared actual changed root scanning, directory creation, observation context, stdout frame ingestion and lock origin. Existing shared deadline/cancellation-at-dispatch, profile/provider checks and known-ID cleanup remain in the runner. The bounded stdout path now refuses split, coalesced and unterminated oversized records, but stderr still needs RUN2's matching protection.

## Test quality

### S4B-RUN-6 — MEDIUM: new filesystem test assumes a host /workspace directory

`packages/sandbox/src/__tests__/codex-runtime-adapter.test.ts:83-84` calls `mkdtemp('/workspace/s4b-skill-stage-')` directly on the developer/CI host. The test does not create or arrange that parent and cannot rely on it on macOS or a clean generic runner. It fails with ENOENT (or host permission failure) before exercising selected-skill staging. This is a test portability defect, not evidence that the production guest path is wrong; this reviewer did not run it.

Fix direction: use a fixture-owned temporary directory with an explicit guest-path-to-host fixture mapping for actual filesystem commands/writes. Do not require host root/sudo or weaken production `/workspace` path validation. Keep the behavioral existing-parent assertions.

The observer fixture now runs real login Bash and a relative PATH rather than calculating a fake executable solely from opts.envs. Its mock is appropriately limited to the SDK transport. The scanner fixture uses actual directories. Neither constitutes guest/native acceptance, and all test outcomes remain root-owned.

## Process / done-ness gaps

The “FINAL” filename identifies the delivered MR commit reviewed here; it does not mean GO or accepted product. Root's all-suite/browser/native gates still require their actual outcomes, and RUN2 plus the host-path test must be resolved. No current evidence baseline or four-runtime readiness is asserted.

## Production safety

**RUN4 closed.** `package-lock.json` now resolves smol-toml 1.9.1 from `https://registry.npmjs.org/smol-toml/-/smol-toml-1.9.1.tgz` with the original integrity. Root previously verified that public tarball integrity. The direct exact dependency remains declared; helper packaging still copies the runtime-aware Python asset through the existing import-meta-relative build script and loads it independently of repository CWD. Clean install/build execution remains a root gate.

## Suggestions only (LOW)

The new local observer fixture inherits the host environment, but unlike the earlier raw-env dump defect it executes fixed observation code and emits only path/hash. A minimal explicit fixture env would improve isolation; this is not another claimed credential leak or blocking runtime finding.

## Skipped checks (transparency: what you intentionally did not check, why)

No tests, DB, builds, network/provider calls, keys, VM changes, application edits or commits. API/default/owned identity/cleanup persistence and UI have independent reviewers. No universal isolation of owner-trusted executable code is demanded.

## Delivered follow-up e3250d5ee418c4e711fe3d7b2aebbbbda67b6f7a

Reviewed the exact clean follow-up commit against parent `40bc1db85b7402d131f49d2b4b3d74c275d136ea`. Of its eight changed existing files, the runner delta is limited to `sandbox-manager.ts` and `codex-runtime-adapter.test.ts`; the other UI/browser changes are outside this scoped verdict. **GO for the bounded runner source delta. RUN2 and RUN6 are closed.** The earlier NO-GO above remains the historical verdict for 40bc1db, not the current follow-up. Root's full gates and native live acceptance remain pending/separate; no test-pass claim is made here.

**RUN2:** both Codex stdout and stderr now use the incremental byte-bound check before pending-frame concatenation. Each stream has its own pending text; overflow on either marks terminal failure, clears both buffers, emits an observable limit error and prevents later success even if a valid completion was already received. Complete stderr lines still follow the diagnostic path, while stdout still uses the native parser. New tests feed split, coalesced and unterminated oversized stderr through the actual manager callback seam and require failure plus cleanup, complementing the existing stdout cases. No new framing-state or Claude-path regression was found in this diff.

**RUN6:** the staging fixture now allocates its host root under `tmpdir()` and translates guest `/workspace` paths in command execution and file writes into that fixture directory. It creates a real pre-existing `.agents` parent, runs the filesystem commands/scanner, checks the written selected skill and removes the fixture in `finally`. It no longer requires a real host `/workspace` or host-root privileges and does not weaken the production guest path validation.

Dependencies, public smol-toml lock origin, shipped helper assets, native config guards, observer post-login PATH/cwd handling and prior RUN1/3/4/5 fixes are unchanged by this follow-up. No application edits, tests, provider calls or operations were performed by this reviewer. This scoped GO is source-review closure only, not overall S4b or four-runtime acceptance.

## Requirements-alignment correction at 0ef2a711b42c18b940ac49ae8b4b8e6dea0e84b4

**CHANGES REQUIRED — S4B-RUN-7 HIGH: one active discovery root was incorrectly narrowed to one skill.** Inspected the current source at the full SHA above. `codex-runtime-adapter.ts:49-51` rejects `len(children) != 1`; line 83 also rejects any selected imported SKILL whenever a recipe-installed root exists. Two ordinary valid skill directories under the same approved cwd `.agents/skills` root therefore fail even though no second discovery root, inactive library, unsafe path or provider override exists. The test that expects an additional child skill to fail encodes this extra product restriction; it does not establish that the restriction was authorized.

The approved [S4b FR-4](01_requirements.md:5) supports selected source and validated recipe. [Architecture](05_architecture.md:21) requires a single root for the control skill during proof, permits recipe setup of supported native source, and excludes universal plugin management. It does not impose a one-skill quota within that root. [Corrective FR-3](review-fixes/01_requirements.md:4) likewise requires the admitted native setup to work consistently. S2's instruction-entry clarification selects the bridge entry into an immutable bundle; it is not a cap on how many native skills a selected startup recipe may install (see [S2 source contract](../../runtime-harness-a/S2-AUTOPILOT.md:24)). S3 preserves explicitly selected startup commands and native content without making every plugin format supported.

My earlier RUN1 closure described the resulting one-skill subset as supported without an explicit requirement establishing that quota. **That part of the closure, and any GO interpreted as approval of this cardinality restriction, is superseded here.** The previously verified stream, PATH, lockfile and lifecycle fixes are not reopened.

Minimal criterion: permit multiple valid skill directories from the selected recipe within one permitted active root; preserve the combined 1000-entry/path/link/profile/runtime limits. Stage selected imported source into the same chosen root under a disjoint owned subtree, preserving references/bytes and refusing collisions without overwrite. Continue rejecting a second active/inactive root. Validation and fresh-task execution must apply the same final union check/staging once per sandbox, so a prospective source collision or budget excess cannot be hidden until task execution. No arbitrary npx/DZ/plugin compatibility is claimed by admitting an ordinary multi-skill tree.

Required concrete regression cases are two valid skills/one root; selected source plus recipe skills in that root; and refusal of collision, second/inactive root, unsafe/link entry and combined 1001 entries. This addendum records source/requirements evidence only; no new test/probe was run, no implementation made, and no Jira issue created. Root retains deduplication and empirical-evidence review before any issue entry or acceptance claim.

## TASK9 delivered review: 15d59a4ac27adb2bd56c451ef6aaf2bbdf4c0705

Compared the six-file delta against `0ef2a711b42c18b940ac49ae8b4b8e6dea0e84b4`. **CHANGES REQUIRED: RUN7 is partially corrected, not closed.** This review is limited to TASK9; the separately discussed Codex native context binding is not part of this verdict.

Implemented correctly on inspection: the scanner accepts multiple valid child skill directories; installed child directories and descendants contribute to its count; source staging computes the prospective union before writing, including its owned target directory, reference directories and source files; existing target collision fails through exclusive mkdir without overwriting recipe content; exact source/reference bytes are retained. Validation and task code now call the same typed `stageCodexSelectedSkill` operation once in their respective fresh sandbox, followed by a final union scan. Positive and negative filesystem tests use temporary guest-path mapping.

**Remaining RUN7 HIGH — accepted user-home root still cannot receive the selected source.** In `codex-runtime-adapter.ts:103-104`, a selected imported skill is refused when the one active permitted root is `/home/user/.agents/skills`; line 112 still hardcodes the target to the cwd root. A recipe installing two ordinary valid skills under the user-home root, with no other active root, followed by selected imported SKILL therefore still fails. TASK9 explicitly requires placing the source in the already chosen root, using the fixed cwd root only when none is active. Choose the inspected permitted `activeRoot` when present, keep the disjoint owned target/collision checks and combined budget, and verify the HOME-root case with portable mapping of both guest roots. Do not create a second root or remove the inactive-root protections.

**Remaining TASK9 MEDIUM — enumeration is not bounded before materialization.** Lines 48 and 59-60 still use `list(os.scandir(root))` and `os.walk` directory lists before incrementing/refusing the 1000-entry count. A directory with far more entries is fully enumerated/materialized first, contrary to TASK9's explicit “no unbounded read-then-limit shortcut.” Count while iterating bounded scandir traversal, including skill directories, and stop as soon as the shared budget is exceeded. Preserve symlink/special-file refusal and the caller deadline; this does not require another scanning service or broader isolation mechanism.

Coverage qualification: the two-skill/cwd-root source union/reference/collision cases are meaningful. However `it.each(['validation','task'])` currently repeats the same staging-function test under two labels; it is not a validation-service→fresh-task integration proof. Add the missing supported HOME-root union case and exact accepted-1000/rejected-1001 boundary, and ensure the actual two callers retain parity rather than claiming it from labels alone. No tests were run by this reviewer, and no application files, probes or operations were changed.

## Independent bounded delta review: 12971be168abd261e747c2f28a191b3b551af51b

**GO for the five-file source delta `15d59a4ac27adb2bd56c451ef6aaf2bbdf4c0705..12971be168abd261e747c2f28a191b3b551af51b`.** This independent pass inspected the actual final adapter, both production callers, launcher forwarding and all five changed files. It closes the remaining HOME-root and incremental-enumeration findings above and TASK10 native context wiring. No additional blocking defect was found within this bounded scope. It does not claim live Codex or overall S4b acceptance.

- **HOME/source union:** `codex-runtime-adapter.ts:127` chooses the inspected `activeRoot`, falling back to the exact cwd root only when none is active. It places the immutable selected source under its revision subtree; exclusive mkdir still refuses collision without overwrite. The HOME case therefore retains both recipe skills and source references in one root, rather than creating a second cwd root. Existing second/inactive-root, symlink and special-file refusals remain. The new portable filesystem fixture checks HOME source/reference bytes, preservation of installed content and absence of a new cwd skill subtree.
- **Incremental combined budget:** scanner lines 47–76 consume `os.scandir` iterators directly, increment before appending directories to the traversal stack, and stop on entry 1001. There is no preceding list materialization or os.walk enumeration. The counter includes the active root, each skill directory and descendants; the prospective source calculation at line 139 adds the missing root when needed, owned target, distinct reference directories and files before writes. The final scan checks the resulting union. New actual-filesystem cases distinguish 1000 accepted from 1001 rejected both for existing content and the source union. Tests demonstrate boundary behavior; the incremental memory/work property is established by inspecting the traversal itself.
- **Actual caller parity:** `apps/api/src/services/harness-validation.ts:266` and `packages/sandbox/src/sandbox-manager.ts:297` each invoke the same typed staging function once in their respective fresh sandbox after successful preparation, using that sandbox's handoff cwd and selected source. Validation reaches success only after the shared union check; task dispatch reaches command-only FM injection only after staging and profile checks. Personal probes have no selected source and use their separate fixed managed script. The added API-backed Codex scenario observes one source stage during validation and another during a fresh task, checks the captured source/recipe material and retrieves an artifact whose fixture creation requires the staged native source. This is meaningful caller-wiring coverage, not evidence of actual Codex discovery from the fixture.
- **Native context:** `codexArgv` reads the existing model metadata and emits `-c model_context_window=196608` for M2.5; missing metadata throws. The manager supplies `fm.model` through the common probe/manual/passive/recipe launcher path. The existing `e2b-template/run-agent.py:95` forwards those arguments to the native executable unchanged. Literal environment/cwd restoration, fixed approval/sandbox/artifact arguments, model/provider guards and credential dispatch boundaries are retained. The added manager tests inspect the actual written runner and dispatched command for each path; the E2E transport fixture also refuses a missing native context argument. This closes the wiring gap, not a claimed observed overflow or an empirical provider-context-capacity test.

Review method: project AGENTS and memory recall applied; code-critic static delta and consumer review. No application changes, test executions, DB/provider calls, keys or VM operations were performed. Root reports local gates PASS independently; their receipts and authorized native acceptance remain root-owned. Generated screenshot/build outputs visible in the review worktree were excluded from the five-file commit delta. Earlier historical verdicts are preserved above and superseded only for the findings explicitly closed here.
