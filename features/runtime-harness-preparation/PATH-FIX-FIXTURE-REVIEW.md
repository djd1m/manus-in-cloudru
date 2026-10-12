# Final S3 handoff fixture delta

Verified HEAD `9dcf43057a121764335fbce69223ecc9ed66d1ca`. Diff from approved product commit 971b455 changes only five lines in `e2e/fixture-server.ts`. **Scoped test-contract review PASS.** No product code changed.

The fixture no longer expects TEST_VALUE in SDK command env, because validated ordinary environment is restored inside the generated launcher after login Bash. It now requires FM_API_KEY, FM_MODEL, exact context196608 and exactly those three SDK env keys. Keyless sandbox-create and preparation-no-FM guards remain unchanged. This corrects the asserted boundary rather than dropping environment-handoff coverage.

Inspected `harness-preparation.test.ts` separately: its real login-Bash test proves PATH reset occurs, then executes the generated launcher with a stub agent and verifies restored custom PATH/cwd/ordinary values, exact SDK credential env, literal shell metacharacters and absent command-substitution marker files. The browser fixture does not execute that real shell and should not pretend it does.

No tests/services/key reads or product edits by reviewer. Root's required browser gate and live evidence on unchanged product971b455 remain acceptance prerequisites.
