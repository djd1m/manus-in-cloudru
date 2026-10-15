# S4d final API / DB / UI source review

Candidate `2ceedf059cab09156962e959cee8807183fa74ac`, parent `c04329298a3f8f7b403771017f8dac06b6f69f60`. Read exact root Git objects, all six changed files, and actual service/component consumers; native staging details remain the other Astra review's responsibility. Applied code-critic fix-delta audit and `dz recall`. No test execution, product edits or provider calls.

**Scoped source GO for API / DB / UI. No remaining concrete findings in assigned scope.** This closes the two findings in `REPAIR-API-DB-UI-REVIEW.md`. It does not assert local gate success or live Hermes acceptance.

## God-object growth (BLOCKING)

None.

## Security violations (BLOCKING / HIGH)

None added. Auth, ownership, private task purpose, FM generation, captured credential authority and Claude-only web boundaries are unchanged from the prior review.

## Architectural concerns (HIGH / MEDIUM)

R1 closed: `apps/api/src/services/harness-validation.ts:285–286` now passes `result.env` to the same guard used by the manager. Conflicting recipe `TERMINAL_CWD` is therefore refused during preparation as well as task execution. Compatible cwd and ordinary environment remain accepted.

## Anti-pattern violations

None added.

## Type / contract issues

No remaining caller mismatch found. The optional handoff environment is supplied at both actual preparation/task callers; absent environment still follows the existing empty-object behavior.

## Edge-case sweep

Prior reviewed behavior remains intact: four independently populated runtime defaults, global Hermes selection without overwriting other defaults, default-only current check identity, owner/private-purpose/latest-check/FM authority, source/recipe revision binding, explicit task override, failed latest check without fallback, stale draft/recheck, recipe editor failure/confirmed cleanup/reload/correction/success, exact downloads and cancellation cleanup. These cases were not weakened by this repair.

## Test quality

- R1 regression is causally targeted: `hermes-preparation-env.test.ts:30–69` invokes the actual `HarnessValidationService.run` path and actual `guardHermesProfile`. It mocks preparation output, asset/executable checks, staging and persistence, but does **not** mock the guard being tested. Redirected `/tmp` must produce failed/confirmed cleanup and one kill before the guard Python command; compatible `.` and exact cwd must produce succeeded/confirmed cleanup and reach that command. Removing the API `result.env` argument would send the redirected case down the successful branch, so this test detects the original omission. It is correctly a service regression, not realDB/native proof; existing separate DB and native tests retain their roles.
- R2 closed: `e2e/hermes-runtime.spec.ts:148–160` registers a PATCH-response wait before clicking enable, checks its successful response, waits for the enabled control, then polls authoritative `{ enabled:true, ready:false }` before the new check. The earlier disabled row can no longer satisfy the assertion.
- Initial F1/F2 remain closed: dedicated Hermes suite guard stays present, unsupported-runtime fixture remains corrected with positive Hermes admission coverage. No rate-limit/config relaxation or arbitrary sleep added.
- The new service test is selected by the normal API Vitest discovery. It does not belong in the realDB runner because its persistence is deliberately mocked.

## Process / done-ness gaps

API/DB/UI source findings from the initial and repair reviews are closed. Root's exact-candidate local gates are separate and still require their own receipt. Paid/native E2B QA remains held/root-owned; synthetic fixtures do not establish native acceptance. Final aggregate source disposition also requires the runtime review.

## Production safety

No deployment, image, provider or rate-limit change in assigned repair. Existing operator asset/helper identity refresh prerequisites remain in force.

## Suggestions only (LOW)

None.

## Open questions for the parent

None.

## Skipped checks (transparency)

No tests/lint/build/browser automation, provider calls or live artifact/404 verification by this reviewer. Read the native staging delta for cross-scope effects; its detailed correctness is assigned to the other independent reviewer. Only this report was written locally.
