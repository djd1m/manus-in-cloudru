# Operator task timeout acceptance mapping

The exact AC-601–AC-604 rows and test paths live in the [canonical acceptance ledger](../cloudru-manus-web/acceptance-map.md). The [specification](specs/operator-task-timeout/spec.md) defines behavior; `docs/evidence/feature-manifest.json` and `npm run docs:check` enforce the mapping. This page does not maintain a second status table.

Local regression checks cover default and custom budgets, validation, all three timeout consumers, and unchanged failure/cancellation cleanup. Activation of the new value applies only to future tasks after a safe API restart. The first real research task failed at the old 600,000 ms command deadline; two partial files were saved privately, without changing that task's recorded status. An independent SDK command-boundary probe is reported only after its own result is final.
