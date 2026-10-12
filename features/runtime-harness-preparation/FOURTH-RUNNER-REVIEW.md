# S3 fourth independent runner/security review

Reviewed Autopilot follow-up snapshot `c9243e19` (54 returned files, including untracked assets/modules) in `/tmp/cloudru-manus-s3-review`. **Scoped static-review verdict: GO.** RUN-9 and RUN-12 are closed by the revised code and targeted regression assertions; the previously open known-native-settings provider channel is now checked. No new blocking runner/helper defect was found in this delta. Root's full tests, sibling API/lifecycle review and live acceptance remain separate gates; this is not a test-pass or S3-delivered claim.

## God-object growth (BLOCKING)

No scoped finding.

## Security violations (BLOCKING / HIGH)

No new finding. The review used root's actual `docs/evidence/claude-settings-env-override-probe.json`: the earlier implementation allowed native settings to reach a local provider and override the model while generated identity files remained unchanged. That receipt explicitly used no real FM credential and confirmed cleanup. Its Node preload marker was **not** created, so the receipt establishes provider/model precedence, not execution of a Node preload.

The new `check_native_settings` checks the managed profile's active settings files plus workspace/initial-cwd/final-cwd ancestor project settings. It requires bounded regular JSON-object files, refuses protected `env` keys, and refuses native `model`/`apiKeyHelper` overrides. It is called before a successful handoff is accepted, including after resolving final cwd. This closes the observed known settings channel while permitting ordinary native plugin/hooks/config content. It does not claim to isolate the future agent from deliberate behavior of owner-trusted executable code.

## Architectural concerns (HIGH / MEDIUM)

**RUN-9 closed:** `profile_state` now inspects only the profile root and its two generated identity files. It no longer recursively imposes a file-size/symlink policy on unrelated installed plugin assets. The new fixture creates a native plugin directory, an internal plugin symlink and a 1 MiB + 1 byte file, writes ordinary native settings, and requires successful preparation. Separate negative fixtures still reject mutation of `runtime-env.json` and protected provider/loader declarations in profile/project settings. Managed profile environment remains applied to the Bash session before recipe execution.

## Anti-pattern violations

No new scoped finding. The bounded wait after stdout EOF and lazy deadline checks remain present; no regression to busy-spinning or abandoning rejected prestarted promises was found.

## Type / contract issues

**RUN-12 closed:** Python and TypeScript now enumerate the protected Node/Python loader/startup fields instead of excluding both entire namespaces. `NODE_ENV=production` and `PYTHONUNBUFFERED=1` survive the handoff in the explicit positive test, while `NODE_OPTIONS`, `NODE_PATH` and `NODE_TLS_REJECT_UNAUTHORIZED` remain absent. Ordinary cwd/export/PATH behavior and bounded UTF-8 JSON handoff are retained.

## Edge-case sweep

Inspected ordinary native install output, protected identity mutation, profile/project settings, final-cwd ancestor checks, settings size/type/refusal, filtered loader exports, timeout after EOF and deadline wrapper behavior. The new known-settings validation does not recursively scan every plugin or attempt universal code inspection. No new semantic deadlock or handoff incompatibility was identified in the changed code.

## Test quality

The helper fixtures now assert both allowed native changes and refused protected changes, rather than only the existence of an environment variable or rejection of all settings writes. Regression bodies cover the specific RUN-9/RUN-12 failures. Existing fixtures for Unicode output, EOF deadline/CPU behavior, minimal host environment and deadline rejection handling remain. Root must execute these on the returned snapshot; this reviewer ran no tests.

## Process / done-ness gaps

All runner/helper findings RUN-1 through RUN-12 are closed at static review for this snapshot. This statement excludes unrelated API/DB/UI findings and does not replace the required actual E2B native preparation, fresh-task CLI consumption, artifact and cleanup evidence. New create-outcome identity coordination is assigned to the sibling API/lifecycle reviewer; the runner still attempts bounded cleanup independently of a thrown ID-persistence operation and preserves keyless-before-agent behavior.

## Production safety

Generated protected identity files remain bounded, nonsymlink entries checked by hash/mode. Known native settings fields are inspected as data; no host execution of user recipes is introduced. Native content remains user-trusted, FM is still injected only into the agent command, and the fixed observed launcher path is retained. Optional operator config and CWD-independent helper asset loading are unchanged.

## Suggestions only (LOW)

None required for this scoped delta.

## Skipped checks (transparency: what you intentionally did not check, why)

No tests, builds, typecheck, network, CLI or live sandbox execution: root owns them. No application edits or commits. DB transactions, full cleanup identity reconciliation and UI acceptance: sibling reviewer. No new infrastructure or universal executable-isolation requirement.
