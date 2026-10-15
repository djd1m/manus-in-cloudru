# S4d repair API / DB / UI review

Candidate `c04329298a3f8f7b403771017f8dac06b6f69f60`, parent `7c95a4b5b25609503d1ed11c577efec610fef975`. Read exact Git objects in the root repository to avoid a moving worktree. Reviewed all four API/DB/browser/fixture changed files plus the changed shared guard contract and its actual API/manager callers. Applied code-critic fix-delta audit and recalled project evidence boundaries. No tests, provider calls or product edits performed.

**Disposition: changes required.** Original F1 and F2 are closed by source. F3's requested scenarios are now present; one new ordering flaw weakens the enable-state assertion. A separate concrete API caller omission leaves validation and task behavior inconsistent.

## God-object growth (BLOCKING)

None in assigned delta.

## Security violations (BLOCKING / HIGH)

No new auth/ownership or FM-key exposure issue found. The guard mismatch below is a false successful preparation receipt; the task-side guard still refuses before FM.

## Architectural concerns (HIGH / MEDIUM)

**R1 — MEDIUM: preparation validation omits the newly required handoff environment.** `apps/api/src/services/harness-validation.ts:285–286`; changed contract `packages/sandbox/src/hermes-profile-guard.ts:92–94`; corrected task caller `packages/sandbox/src/sandbox-manager.ts:433`. The guard now checks `handoffEnv.TERMINAL_CWD`, and the manager supplies `handoff.env`, but the API preparation caller still omits `result.env`. A successful recipe that exports `TERMINAL_CWD=/tmp` keeps that variable in the shared helper's captured environment (`harness-prepare.py:219–223`). Preparation validation calls the guard with its default empty object; the guard's Python command also does not receive the handoff environment. It therefore records success and makes the recipe eligible. The same recipe in a user task fails at the manager guard before model execution. This breaks the locked requirement that preparation and fresh tasks apply the same native authority checks and misleads the user into launching a recipe the application already knows it cannot run. Pass `result.env` at the API call site and add a focused validation-caller regression; the new guard unit test alone does not exercise this consumer.

## Anti-pattern violations

No additional finding.

## Type / contract issues

R1 is the sole new caller-contract mismatch found. No changes to API auth, selection, v7 snapshot schemas, rate limits, web ownership or settings services in this repair.

## Edge-case sweep

- Four-runtime fixture now gives each runtime its own valid configured asset and current synthetic receipt. The new case creates four distinct populated default harnesses, checks all four persisted values, switches the global runtime to Hermes, and checks all four again. This closes the cross-runtime independence gap.
- Default-only current authority is still directly asserted by the existing Hermes case (`hermes-runtime-db.test.ts:125–133`): `requirePersonalReady` succeeds and a subsequent admitted task carries the original checkId. Existing shared CAS/check-identity coverage remains credited; no duplicate matrix requested.
- Browser recipe flow now uses the actual Hermes editor to save a failing recipe, validate it, observe failed/confirmed cleanup, reload that failure, save a corrected recipe, validate success/confirmed cleanup, reload success and launch that exact revision. Fixture failure is explicit synthetic exit17, not a seeded readiness row.
- Existing source upload, explicit Hermes task-picker selection, snapshot revision assertion and exact download remain intact. Corrected recipe launch retains explicit runtime/revision and artifact assertions. Existing stale draft/explicit selection and failed latest-check tests are unchanged.
- Disable uses actual UI/API, awaits disabled UI state, checks readiness false, then re-enables and performs a fresh successful check. The intermediate enabled-but-unchecked assertion has R2 below.

## Test quality

**R2 — MEDIUM: re-enable assertion can read the pre-mutation disabled state.** `e2e/hermes-runtime.spec.ts:148–149`. Immediately after clicking “Включить”, the test sends `GET /api/runtime-settings` and asserts only `ready:false`. Playwright click completion does not await the asynchronous PATCH in `PersonalRuntimePanel.action`. A GET that wins that race sees the previous disabled row and passes, without establishing that re-enabling preserves unchecked status. The later recheck auto-waits for an enabled button and can succeed regardless, so it does not close this evidence gap. Await the enable PATCH response or authoritative enabled UI state, then assert `{ enabled:true, ready:false }` before starting the new check. This is the exact stale-after-click pattern the accepted handoff excludes; no sleep/retry workaround or rate-limit change is needed.

Original findings status:

| Initial finding | Repair source disposition |
| --- | --- |
| F1 dedicated browser isolation | Closed: spec line5 checks `S4D_HERMES_LOCAL`; existing explicit command sets it. Default and dedicated timeout/config boundaries preserved. |
| F2 obsolete unsupported Hermes fixture | Closed: unsupported value is now `unsupported`; both OpenCode and Hermes positive cases assert the runtime passed into admission. |
| F3 four defaults and actual disable/recipe recovery | Substantive coverage added; R2 remains for the re-enable assertion. |

`apps/api/src/app.ts`, `routes/tasks.ts`, default Playwright config and dedicated config are unchanged by repair. No production rate limit was weakened. Source isolation is repaired; only root's new gate receipt can establish whether the prior default-suite 429 has disappeared. No exclusive historical 429 cause is asserted here.

## Process / done-ness gaps

This is source review of the repair, not a local-gate PASS or live acceptance. Root is running the exact-candidate gates separately. Address R1/R2 through Autopilot; native guard/parser/source correctness remains subject to the other Astra review.

## Production safety

No new deployment/config mutation in assigned delta. Operator asset/helper identity and live native receipts remain root-owned prerequisites.

## Suggestions only (LOW)

None.

## Open questions for the parent

None requiring owner clarification.

## Skipped checks (transparency)

No tests/lint/build/browser automation or provider calls performed. Shared native changes were read for API-caller effects, not independently approved wholesale; the runtime reviewer owns that audit. No product code was changed; only this report was written.
