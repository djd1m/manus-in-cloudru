# S3 cancellation race-fix independent runner review

Reviewed the actual published commit **`ef389d4d061c1c508ec6d6e4e9ebe512341bfd1c`** checked out in `/tmp/cloudru-manus-s3-review`. Application files are clean; root-owned generated `apps/web/.next-live-s3/` was excluded. **Scoped static-review verdict: GO. RUN-13 is closed by code and targeted regression assertions.** This supersedes the cancellation blocker in `LIVE-FIX-REVIEW.md`; root still owns full test results, the live acceptance rerun and the separate API/UI review.

## Cancellation dispatch boundary

`packages/sandbox/src/harness-preparation.ts` runs the caller's `beforeDispatch` check after the final syntax/recipe upload, under the existing deadline. It then invokes a synchronous `atDispatch` check inside the same lazy deadline callback immediately before `sandbox.commands.run`, with no intervening await. Both syntax and actual preparation use this sequence.

For real tasks, `SandboxManager` supplies its cancellation check to both hooks; it therefore covers cancellation during workspace preflight, source staging, lifecycle persistence and helper/recipe uploads. It also repeats the synchronous guard at CLI command dispatch. A failed sandbox kill no longer allows the flow to proceed into a not-yet-started recipe or CLI solely because an earlier prerequisite completed successfully.

For validation, the asynchronous check reads persisted cancellation/deadline state after upload. A local cancellation latch is set before waiting for cancellation persistence/cleanup, and the synchronous dispatch check reads it immediately before syntax/preparation command submission. This closes the local interleaving between the asynchronous DB check and the actual SDK call. The latch is removed when the validation runner completes; normal terminal-state and cleanup behavior are retained.

## Regression assertion review

`packages/sandbox/src/__tests__/harness-preparation.test.ts` gates task preflight or recipe upload, makes kill reject, accepts cancellation, releases the gate and requires task interruption with neither preparation-helper nor CLI dispatch. `apps/api/src/__tests__/harness-validation-db.test.ts` similarly gates syntax/preparation upload, cancels with failed kill, releases the gate, waits for runner completion and checks no syntax/preparation dispatch plus a persisted cancelled status. These fixtures exercise the formerly broken schedule rather than only checking callback presence. This reviewer inspected their bodies but did not execute them.

## Preserved invariants

- The shared workspace/artifact preflight remains before staging/user code in task and preparation-validation paths, with symlink/writability checks, the existing bounded operator repair and post-repair checks.
- Python and shared syntax generators still capture each raw step's status before progress reporting; failed AND-list steps stop subsequent steps while explicit OR recovery, one-session cwd/exports, heredocs and pipefail remain intact.
- Managed profile environment, specific generated identity checks, allowed native plugin files/links, known native provider/loader settings refusal and ordinary environment preservation remain in place.
- Dispatch checks consume the original execution deadline; they do not reset task/recipe budgets. Cleanup still has its separate finite attempt budget.
- Known sandbox ID recording and bounded cleanup remain independent of successful recipe dispatch. Cancellation failure does not mark a failed kill as confirmed. The new guard throws into the existing cleanup path and does not discard its known identity.
- Keyless sandbox creation and preparation remain separate from per-command FM injection at the agent boundary.

No new blocking runner/helper defect was identified in this commit. No application edits, tests, builds, network calls, live probes or commits were performed by this reviewer. Scope remains the accepted trusted-code S3 contract; no universal isolation guarantee or new infrastructure requirement is introduced.
