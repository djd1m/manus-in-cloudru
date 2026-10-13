# S4b initial independent runner/config review

Snapshot **`e0877ce8-8656-58af-81e8-e313916c80a5`**, applied on base `484801c` in `/tmp/cloudru-manus-s4b-review` (54 returned files, including 15 new untracked files). **Verdict: CHANGES REQUIRED.** This is not a final delivered-commit review. Root owns tests and final-delta/live acceptance; this reviewer performed static inspection only and changed no application code.

Read the new adapter/parser/TOML guard/material files as well as tracked changes, relevant fixture bodies, the installed smol-toml package/source/lock entry, approved plan and prior native-config research. Code-critic and project recall inform the review. API/default/authority/UI findings belong to the sibling reviewer.

## God-object growth (BLOCKING)

No scoped finding.

## Security violations (BLOCKING / HIGH)

### S4B-RUN-1 — HIGH: native setup accepted by preparation is rejected by actual task staging

`packages/sandbox/src/codex-runtime-adapter.ts:30-35` refuses every existing active `.agents/skills` directory before considering whether the selected recipe intentionally created it. `SandboxManager` invokes this after `runPreparation`; `HarnessValidationService` validates the same recipe/profile but never applies this native-root check. Consequently a Codex recipe such as `mkdir -p /workspace/.agents/skills; ...install the selected skill...` can receive preparation success and confirmed cleanup, then deterministically fail the actual task with `Unmanaged Codex skill root exists`, before CLI dispatch. This also affects recipe-only material with no imported source because the refusal precedes the no-source return. The approved S4b contract permits the explicitly selected recipe to set up supported native source; it requires excluding inactive material, not rejecting the selected setup itself.

Fix direction: establish/track the selected managed discovery root consistently in validation and task preparation, or verify that the resulting root belongs to the selected setup; continue refusing unexpected inactive roots. Do not solve this by copying all library assets or universally approving plugin content. Add a validation→fresh-task regression for an admitted recipe that creates its selected native skill root.

### S4B-RUN-2 — HIGH: stream limit is enforced after unbounded chunk accumulation

`packages/sandbox/src/sandbox-manager.ts:163-169` concatenates `stdoutPending`/`stderrPending` with each incoming chunk and splits only on newline. The new parser's 262144-byte check in `codex-event-parser.ts:8` runs only after a complete line reaches it. A long or unterminated native JSON record can therefore grow retained memory without the advertised frame bound; a stream of chunks without newline never reaches the guard. Once a large complete record arrives, it is silently discarded rather than producing a bounded observable refusal/truncation outcome. The approved TASK-4 explicitly calls for bounded chunk/frame handling, not merely a check on an already assembled string.

Fix direction: enforce a bounded framing policy at SDK chunk ingestion before retaining/concatenating an oversized frame, with a clear error or documented bounded discard state. Preserve normal split-frame/Unicode behavior and cleanup. Exercise the actual onStdout/onStderr callback path with multiple chunks, including an unterminated oversized frame; the current parser-only `repeat(262145)` test cannot detect this defect. This is a host resource boundary, not a request to isolate arbitrary trusted user-code behavior.

## Architectural concerns (HIGH / MEDIUM)

### S4B-RUN-3 — MEDIUM: selected skill cannot be staged under an existing harmless .agents parent

`packages/sandbox/src/codex-runtime-adapter.ts:39,46-49` unconditionally runs `mkdir -m 700 <cwd>/.agents`. Its preceding guard checks `.agents/skills`, not whether `.agents` already exists. A valid recipe that creates `<cwd>/.agents` for unrelated supported agent material, while leaving `.agents/skills` absent, passes the root check but then fails with EEXIST. This is separate from rejecting a populated native root: even an empty ordinary parent directory breaks selected source loading.

Fix direction: safely reuse a checked existing nonsymlink parent directory while creating the owned skill subtree; retain traversal/symlink refusal. Add existing-parent and selected-root staging cases to the real command-boundary fixture instead of always returning success for mkdir.

## Anti-pattern violations

No separate stylistic finding. The fixed runtime descriptor and one lifecycle remain appropriate; a generic runtime platform is not requested.

## Type / contract issues

The v5 neutral material avoids embedding a false Claude execution plan. The common accessor is used for source/recipe/context; v5 authority constraints and API selection are separate review areas. Model/context still use shared metadata. Codex setup calls the existing configurator keylessly, protects generated runtime-env/profile/gateway identity, and retains ordinary cwd/env/PATH restoration before the observed launcher. No direct provider-override escape was established in the inspected managed TOML path.

The TOML guard reads bounded regular nonsymlink home/project files under the permitted workspace ancestors and rejects provider/model/profile activation changes. This launch does not pass `--profile`; its allowed base/project fields also reject profile selectors, so the unselected `<name>.config.toml` files identified by local 0.162.1 help are not automatically a demonstrated bypass here. Do not call their mere existence a vulnerability without proving activation. Root's actual active-layer/profile and native discovery gates still apply.

## Edge-case sweep

Reviewed keyless create, no user recipe in personal probe, staged-only nonce script, final-cwd AGENTS generation, source/selected entry materialization, same-profile configuration, literal env quoting, actual-dispatch cancellation and shared deadline/cleanup reuse. The probe artifact is only written by simulated native dispatch in the fixture; production stages the controlled script and requires the exact artifact.

Codex parser state is per process, retains command item IDs and deduplicates start/completion phases. Recovered command exit 17 and startup item errors are diagnostics/tool outcomes; turn.failed remains fatal, process nonzero cannot pass, and missing turn completion fails. The current parser does not emit thread.started/thread_id, but no new resume/session-identity behavior is claimed here; returned-code/live event presentation should remain honest about that limitation. No fabricated credential rejection classification was added.

## Test quality

Existing new tests cover derived parser envelopes, recovered tool failure, terminal/process refusal, managed provider values and selected source copying. They do not cover a recipe-created native discovery root, an existing `.agents` parent or the manager's real multi-chunk frame bound. The native adapter fixture returns success for all mkdir/root-check commands, masking S4B-RUN-1/3. Add behavioral fixtures for those concrete counterexamples. Root owns their execution; no tests were run by this reviewer.

## Process / done-ness gaps

No actual Codex personal-check/source/recipe/native skill/artifact/cancel/cleanup acceptance is claimed. The new fixture describes itself reconstructed synthetic; retained native receipts are not product readiness. Final review must compare the actual delivered commit against this snapshot and retain all Claude/S3 gates, especially after the shared helper hash changes.

## Production safety

### S4B-RUN-4 — HIGH: new pinned dependency reintroduces a private registry into the clean build lock

`package-lock.json:7645-7648` resolves `smol-toml@1.9.1` to `https://pkg.sbercloud.tech/artifactory/api/npm/proxies-npmjs/...`, while the checked-in `.npmrc` explicitly selects `https://registry.npmjs.org/` and surrounding locked packages use that public origin. npm ci consumes the locked resolved URL, so clean image/CI installs again depend on access to the corporate registry—the previously verified packaging regression recorded in project memory. No such build-network dependency is authorized by adding a public TOML parser. This review did not attempt a network install.

Fix direction: retain the reviewed exact package version/integrity but record the public package tarball origin consistently, then root verifies the clean install/build path. The dependency itself is directly declared and pinned; installed metadata identifies BSD-3-Clause and Node >=18, and its parser has a finite default nesting limit. No guest TOML library or install step is introduced. Those positive properties do not fix the lock origin.

## Suggestions only (LOW)

No additional blocking policy should be added from the mere presence of unselected profile files or trusted recipe code. Keep native-source allowances and protected-field checks targeted.

## Skipped checks (transparency: what you intentionally did not check, why)

No tests, DB, builds, provider/web calls, VM/key operations, application edits or commits. Root owns execution; sibling reviewer owns API/readiness/default/ownership/UI. The unconditional Claude “Bash tool” wording in the Codex personal-check prompt was communicated to that reviewer for their scope rather than duplicated here.

## R2 narrow delta: snapshot 1b34d3c1

Compared `/tmp/cloudru-manus-s4b-round2-review` with the unchanged initial worktree, limited to `codex-runtime-adapter.ts`, its test and `sandbox-manager.ts`. **Verdict remains CHANGES REQUIRED. S4B-RUN-1 through RUN-4 are all still open**: none of the native-root/parent handling, stream framing, or lock-origin code changed. Root has independently verified that the public npm smol-toml 1.9.1 tarball matches the lock integrity; normalizing the locked URL can retain that exact version/integrity. This reviewer did not download or install it.

### S4B-RUN-5 — HIGH, new: executable observation does not use the environment/cwd of actual dispatch

The new `observeCodexExecutable` passes recipe PATH through SDK `commands.run(..., {envs:{PATH}})` and resolves `shutil.which('codex')` in a Python command. Root's existing [PATH handoff diagnosis](../../runtime-harness-preparation/PATH-HANDOFF-DIAGNOSIS.md) already demonstrates SDK 2.46.1 invokes `/bin/bash -l -c`, which resets the supplied PATH **before** even a directly requested Python process. Actual `codexArgv` deliberately restores validated PATH after that login shell through `/usr/bin/env`. Thus the new second observation can certify the default Codex while final dispatch selects a different recipe-PATH executable. The added fixture reads `opts.envs.PATH` itself and returns the corresponding fake path, omitting the precise login-shell behavior that breaks the check. Additionally, observation does not enter `handoff.cwd`, so relative PATH entries are resolved from a different directory than the final launcher.

Fix direction: if retaining this identity check, resolve under the same actual cwd and literal post-login environment restoration as final dispatch, with a faithful SDK-login fixture including absolute and relative PATH cases. Preserve ordinary recipe PATH/cwd; do not replace the issue with a generalized trusted-code isolation architecture. Root may instead choose a genuinely fixed native executable dispatch only if it is grounded in the existing launcher contract. A check of a different environment is not sufficient.

Latest bounded repair brief: retain RUN-1/3 native-root/parent support fixes, RUN-2 real chunk-boundary bound, RUN-4 public lock URL normalization, and fix the new observation context/test in RUN-5. No tests, probes, provider calls or code edits were performed for this delta review.
