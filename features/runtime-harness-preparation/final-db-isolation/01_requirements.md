# Final DB isolation fix requirements — S tier

- FR-1: RUN_DB_TESTS=1 runs test files sequentially against shared manusru_e2e so app startup reconciliation cannot mutate another file's live validation fixture. Ordinary unit file parallelism and all within-test Promise.all race coverage remain unchanged.
- FR-2: Delayed-create tests await a deferred signal from inside factory.create before cancelling/releasing; no database pending flag or sleep substitutes for actual factory entry. Delayed promises are released/drained in bounded cleanup on assertion failure.
- FR-3: Preserve exact cancelled, retained ID, failed cleanup, no user-code dispatch and admission/deletion refusal assertions. No production status, service, schema, credential, network or timeout change; no blanket retries or acceptance of alternate failed status.
- NFR-1: Autopilot GPT-6 Sol alone edits the two existing test/config targets. Root reruns complete DB gate and docs:record/check before publishing/S4 dispatch; preserve failed diagnostic receipt. No new module/export: K1 not applicable.
