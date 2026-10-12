# S3 live attempt1 — L2 workspace failure

2026-10-12. [Receipt](../../docs/evidence/runtime-harness-s3-live-ui-attempt1.json), product snapshotc9243e19 with root-reviewed product-identical test-only follow-up20063d76. Actual UI3223/API4223, fresh QA account in manusru_e2e, approved dedicated FM key saved only in QA settings with modelM2.5; key input cleared. No owner settings changed.

L1 PASS: invalid Bash rejected; corrected recipe syntax succeeded without preparation eligibility. Both syntax sandboxes were removed, control GET404.

L2 failed before npm or any FM-backed task. The actual preparation log reports permission denied creating `/workspace/qa-child`, followed by permission denied creating `own-bin`; exit1/currentStep1. The validation runner creates the pinned sandbox and verifies assets, then calls runPreparation, without the existing task-manager writable workspace/artifact repair. The pinned image's root-owned workspace therefore blocks the ordinary user recipe. This is an actual application preparation path prerequisite failure, not evidence that npm or the keyless package fixture is broken.

Fixture nuance: its first step used `mkdir ... && cd ...`; bash set-e can continue when the non-final command of an AND-list fails. The later step still failed as expected, but currentStep1 does not prove successful mkdir. A corrected fixture should use separate newline commands; it must not hide the underlying permissions failure by doing privileged repair inside the recipe.

All three owned sandboxes were killed by application cleanup and returned404. L3–L6 were not run; no retry or product fix was made. Own QA user, harness and validation rows are preserved for root diagnosis (IDs in receipt), not silently removed after failure. No active owned resources remain. Root owns the Autopilot fix and authorizes a new attempt only after a named cause is corrected. No S3 OpenSpec PASS/baseline updated.

## Independent Astra runner follow-up

The live failure and root's subsequent trusted local helper reproduction expose two **HIGH correctness defects** in the accepted S3 contract. They supersede the earlier scoped static GO for these paths; neither calls for a VM change or a privileged user recipe.

1. **Validation/task prerequisite divergence.** `apps/api/src/services/harness-validation.ts` observes the created guest and stages source/runs preparation without the workspace/artifact writability prerequisite already present in `packages/sandbox/src/sandbox-manager.ts`. Extract that existing bounded operator-owned preflight and call it in both execution paths, after observed-asset checks and before source staging/user commands. Preserve its symlink checks, writability checks, narrowly scoped existing repair and rechecks under the same fixed execution deadline. Failure must follow ordinary cleanup and must never run the recipe or inject FM. Do not move infrastructure repair into the user fixture to make acceptance pass.

2. **A failed raw step is masked by the progress write.** Root's trusted helper reproduction on `20063d76` used `['false && echo unreachable', 'printf next > next.txt']` and observed exit 0, completedSteps 2 and laterStepRan true. Bash exempts the non-final AND-list command from `set -e`; the whole raw step returns nonzero, then the generated successful progress `printf` overwrites that status. FR-5 requires a failed ordered step to stop later steps. Immediately capture each raw step's final `$?` before any instrumentation, exit with that code when nonzero, and publish completed-step progress only after success. Preserve one Bash process, `pipefail`, cwd/exports, heredocs and explicit shell recovery such as `false || true`. Do not fix this by wrapping raw steps in a subshell, `eval`, or a function/conditional context that changes Bash `errexit` semantics. Keep the Python runner and shared `recipeShellScript` syntax generator equivalent.

One scoped Autopilot return should cover both fixes, with behavioral regressions for failed AND-list → exit 1/no later file/no completed first step; intentional OR recovery → later step runs; and retained ordinary failure, pipeline, heredoc, cwd/export behavior. Validation tests must prove the shared workspace preflight runs before staging/user code and fails closed with cleanup. Root then reruns the named live L2 path before continuing L3–L6.

This follow-up is static contract review using root-provided empirical outcomes. The independent reviewer executed no commands from a recipe, tests or live sandbox probes and made no application edits.
