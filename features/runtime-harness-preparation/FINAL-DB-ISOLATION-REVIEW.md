# Final DB isolation repair review

Read exact git diff `9dcf43057a121764335fbce69223ecc9ed66d1ca..b4299d193324f824c02ea11d1fa5b144eaabe039`. **GO for integration and actual gate reruns.** Only the two approved targets changed: API Vitest configuration and harness-validation DB fixtures. No product/runtime/service/schema change.

RUN_DB_TESTS=1 now sets fileParallelism=false; other invocations retain default file parallelism. Existing in-file Promise.all cancellation races remain unchanged. This prevents the full-app startup recovery fixture from competing with another DB spec's live jobs without disabling the recovery behavior under test.

Both delayed-create fixture families now resolve factoryEntered from inside create after assigning release, and await that signal before cancellation. The previous DB-pending polling barrier was removed. Exact cancelled/retained ID/failed cleanup/admission/deletion checks and one-kill/persistence-recovery assertions remain. Completion uses bounded vi.waitFor, not arbitrary sleeps or accepting alternative status. Finally releases the pending fake and waits boundedly for its owned runningIds entry to drain; the private state check is teardown synchronization, not substituted behavioral evidence.

No assertion weakening, blanket retries, product terminal-status overwrite or loss of deliberate within-test concurrency found. Reviewer did not execute tests or edit source. Root must rerun complete real DB gates and interrupted docs:record/check on the integrated head; this code review is not evidence those commands passed. Preserve prior failed logs and product/live source lineage.
