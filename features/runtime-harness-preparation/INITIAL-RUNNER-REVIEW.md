# S3 initial independent runner/security review

Snapshot: Autopilot `05153934`, applied with tracked and untracked files under `/tmp/cloudru-manus-s3-review`. Reviewed 2026-10-12 against the gated `features/runtime-harness-preparation` requirements/architecture/brief and the detailed S3 profile/deadline contract. **Verdict: CHANGES REQUIRED.** This is an initial static review while Autopilot validation is ongoing, not a final acceptance claim.

Scope: shipped Python helper, preparation handoff, sandbox-manager task lifecycle, shared recipe/asset contracts, operator config/asset observation and their tests. DB/API/UI review is separately owned. `.agents/skills/code-critic/SKILL.md` governs this review; project recall was consulted. No application code was edited and no tests, user commands, network calls or live probes were executed by this reviewer.

## God-object growth (BLOCKING)

No scoped module crosses the 700-line rule.

## Security violations (BLOCKING / HIGH)

### RUN-1 — HIGH: preparation commands do not receive the managed native profile

`packages/sandbox/assets/harness-prepare.py:32-37,49-50` creates the managed Claude profile but discards `configure()`'s returned environment and never loads `runtime-env.json` into the Bash child. The child receives only the helper's process environment, which `runPreparation` supplies with FM model/context, not `CLAUDE_CONFIG_DIR` or the protected Anthropic provider configuration. Consequently a keyless native command such as a Claude configuration/MCP registration command uses its ordinary default home/profile, whereas final `run-agent.py` subsequently loads the distinct managed profile from `runtime-env.json`. A successful preparation can therefore install/register into a profile the actual task will not use. This violates FR-5 and the explicit same-profile installer/CLI contract; merely creating the directory is insufficient.

Fix direction: apply the checked nonsecret managed profile environment to the Bash session and rebuild protected identity fields for final launch; test that preparation and the actual launcher observe the same `CLAUDE_CONFIG_DIR`, provider model and existing installed fixture config.

### RUN-2 — HIGH: Node loader variables cross the protected handoff boundary

`packages/sandbox/assets/harness-prepare.py:14,93-94`, `packages/sandbox/src/harness-preparation.ts:53-55`, and `sandbox-manager.ts:232` omit `NODE_OPTIONS` and `NODE_PATH` from both protected-field checks. A recipe exporting `NODE_OPTIONS=--require=/workspace/bootstrap.js` passes the helper and TypeScript validator and reaches the credentialed Node-based Claude CLI. The S3 contract explicitly requires a loader/startup denylist and tests; denying Python/dynamic-linker fields alone does not cover the selected Node runtime. This finding enforces that declared handoff contract; it does not claim trusted user code is generally unable to access its own FM authority after launch.

Fix direction: define and test the protected loader/startup fields for the actual selected runtime, preserve ordinary PATH/exports, and consistently rebuild/refuse protected values at both boundaries.

### RUN-8 — HIGH: local helper fixtures persist the host process environment outside their temp directory

`packages/sandbox/src/__tests__/harness-prepare-runner.test.ts` invokes `spawnSync('python3', ...)` without an explicit minimal environment. The helper then launches Bash with the inherited environment and writes `env -0` to the fixed `/tmp/manus-recipe-env` path (`harness-prepare.py:45,49`), before any protected-variable filtering. The fixture only deletes its separate `mkdtemp` directory, leaving this raw host environment dump and the shared helper artifacts behind. Running the tests in a developer/operator shell can therefore persist available host credentials outside the fixture cleanup boundary; no actual secret read is needed to establish the defect. Concurrent test invocations also share these fixed files. Root independently noticed and removed its own probe dump without reading it.

Fix direction: launch trusted local fixtures with an explicit minimal nonsecret environment and isolate all helper artifacts beneath the fixture-owned temporary directory; clean them on every exit. Keep the production guest's server-selected protocol paths and keyless contract distinct from host test isolation.

## Architectural concerns (HIGH / MEDIUM)

### RUN-3 — HIGH: recipe timeout stops being enforced when output closes before the process exits

`packages/sandbox/assets/harness-prepare.py:58-74` monitors the deadline only while the stdout selector has entries. After EOF it calls an unbounded `proc.wait()`. The valid recipe `exec >/dev/null 2>&1; sleep 60` closes the captured output immediately; with `timeoutMs=1000`, the helper then waits for the long-running process rather than enforcing its cap or killing the process group. The caller's separate SDK timeout is not proof of the helper's advertised process/deadline semantics and itself has an extra one-second allowance. FR-8 requires the actual preparation to remain bounded even when output is absent.

Fix direction: continue deadline/cancellation supervision until both process exit and output drain; use a remaining-time process wait and terminate/reap the group on timeout. Add an EOF-before-exit fixture.

### RUN-4 — HIGH: fixed execution deadline is not applied to identity checks and all preparation I/O

`packages/sandbox/src/sandbox-manager.ts:129-134,175-177` awaits `assetObserver.pre/guest` without racing the task deadline. `apps/api/src/services/e2b-asset-observer.ts:15-17,22-25` does not accept a remaining budget for control requests/getInfo and gives the guest probe a fresh fixed 10 seconds. Thus a pending metadata/getInfo request can hold an already admitted task or allocated sandbox after the execution deadline; the next `remaining()` check happens only when it returns. Related new preparation calls have the same gap: helper/source file writes and handoff read are not deadline-bound, and `harness-preparation.ts:44` grants `remaining + 1000` instead of the remaining execution budget. CLI remainder accounting is present, but does not make the preceding awaits obey the fixed total budget.

Fix direction: propagate one deadline through identity and preparation operations, bound/abort waiting at that deadline, and reserve the separate cleanup budget only for cleanup. Test a stalled observer/getInfo and a slow preparation transition, not only create timeout.

### RUN-5 — HIGH: late-create cleanup is skipped when recording the returned ID fails

`packages/sandbox/src/sandbox-manager.ts:148-157` places `await lifecycle.known(created.sandboxId)` before `created.kill()` inside one try block. When a create resolves after the task deadline and persistence of its ID fails, control jumps directly to the catch, which only tries to mark cleanup failed and log an error. The code has the actual sandbox object but never attempts to terminate it. This is precisely the late-create/cleanup path required by FR-7; transient DB failure must not suppress the available kill operation or lose the retained identity needed for recovery.

Fix direction: separate durable-ID persistence failure handling from unconditional bounded cleanup of the returned sandbox; retain/report unresolved identity and do not mark cleanup confirmed unless it was actually observed. Test a delayed successful create with `known()` rejecting.

### RUN-6 — HIGH: interrupt cleanup has no finite attempt budget

`packages/sandbox/src/sandbox-manager.ts:56-62` awaits the raw `sandbox.kill()` promise, although `killById`, late-create cleanup and generator-finally cleanup use a 10-second race. When kill stalls during a running preparation/CLI, the interrupt call and its request can remain pending indefinitely. The eventual generator-finally race does not settle this independent caller. This violates the explicit separate finite cleanup-attempt contract.

Fix direction: use a shared bounded cleanup operation for interruption and finalization, with the persisted unresolved state remaining visible on timeout; test a never-settling kill promise during interrupt.

## Anti-pattern violations

No separate stylistic finding; the concrete lifecycle/deadline defects above take priority.

## Type / contract issues

### RUN-7 — MEDIUM: permitted log bytes can create an oversized handoff and fail a successful recipe

`packages/sandbox/assets/harness-prepare.py:69-81,98` retains 128 KiB of output but serializes with Python's default `json.dumps(..., ensure_ascii=True)`. `packages/sandbox/src/harness-preparation.ts:46-47` then rejects the entire handoff above 196608 bytes. For example, 40,000 ordinary Cyrillic characters are only 80,000 UTF-8 log bytes, yet their JSON escaping alone occupies 240,000 bytes. A successful recipe printing that allowed output is converted into preparation failure. Logs rich in escaped control characters, or a near-limit log combined with the separately allowed environment, can hit the same envelope mismatch. The agreed behavior is bounded/truncated reporting, not failure for otherwise valid output below its advertised bound.

Fix direction: define one byte-safe serialized handoff envelope, account for JSON escaping and all fields, truncate log payload with a truthful flag, and test Unicode/control-character output through the TypeScript consumer.

## Edge-case sweep

Reviewed one Bash session, ordered steps/heredocs, process status rather than printed success, cwd resolution beneath workspace, exported-variable parsing, source staging, profile creation, cleanup on ordinary failure, late creation, task deadline, output truncation and asset lookup. Existing code preserves ordinary exports/cwd in the normal path and does not evaluate the returned environment on the API host. The helper and source paths are selected by the server. Identified exceptions are above.

## Test quality

The actual local helper tests currently cover cwd/export/heredoc preservation and stop-on-failure/printed-success spoofing. They use a stub configurator, but never assert that its returned profile environment is visible inside the Bash child, so RUN-1 escapes. There is no direct helper test for closed-output timeout, protected Node loader fields or Unicode handoff envelope. Sandbox fixtures cover keyless create, credential injection only for the agent command, cancellation during preparation and late-create success cleanup; they do not cover failed ID persistence, stalled interrupt kill or stalled observer deadlines. Add regression assertions for the concrete defects above. Root owns execution and final pass/fail evidence. Root also reports the existing helper fixtures fail on macOS temporary-path aliases before reaching their semantic assertions: canonicalize the trusted fixture workspace consistently rather than weakening the production workspace boundary.

Root's independent trusted local reproductions, with canonical workspace, confirmed **RUN-1** (a command requiring nonempty `CLAUDE_CONFIG_DIR` exits 1) and **RUN-3** (stdout EOF followed by a 2.5-second sleep exits 0 after 2553 ms despite `timeoutMs=1000`). Root recorded the bounded, nonsecret result at `/tmp/cloudru-manus-s3-helper-repro.json`; this reviewer did not execute the probes or inspect any raw environment dump.

## Process / done-ness gaps

No live S3 install/Claude/profile/artifact/cleanup acceptance is claimed. Root must still prove the same native profile and exported cwd/env in the real fresh task, package installation under the approved policy, artifact download and confirmed cleanup. An initial passing fake-sandbox test would not close those gates.

## Production safety

Positive inspected properties: recipe sandboxes are created with empty env; FM is supplied only to the final agent command via SDK envs, not string interpolation. Asset checks compare operator tag/build-ready state, actual template ID and small launcher/configurator hashes before user preparation; `imageDigest` remains null and accepted mutable-tag limitations are preserved. Optional missing asset configuration disables recipes without rewriting the passive path. `helperBytes` resolves relative to `import.meta.url`, and the package build copies the Python asset into `dist/assets`, independently of the caller's CWD. These are source-inspection observations, not build/live evidence.

## Suggestions only (LOW)

None.

## Open questions for the parent

The API's new host-side syntax checker requires a `bash` executable, but the current API Docker stage is `node:22-alpine` with no Bash installation. This deployment issue was sent to the API/domain reviewer to avoid duplicate ownership; root should ensure its final review/report includes it.

## Skipped checks (transparency: what you intentionally did not check, why)

- Tests/typecheck/build/network/live execution: prohibited for this critic pass; root runs them.
- DB admission/cancel CAS/restart reconciliation/fingerprint consistency and UI lifecycle: sibling reviewer owns them.
- Universal isolation against deliberately trusted recipe code, FM proxy architecture and native activation for other runtimes: explicitly outside this S3 contract.
- Operator template/SG mutation or new infrastructure: neither performed nor required by this review.
