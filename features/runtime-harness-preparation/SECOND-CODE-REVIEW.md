# Independent S3 second-pass review

Snapshot `c1e36f94`, 49-file return applied in `/tmp/cloudru-manus-s3-review`; reviewed tracked and untracked API/domain/UI additions. Static review only; root runs tests. **NO-GO narrowed to the two concrete issues below**, plus the separate helper/security review and final validation/live gates.

| Initial finding | Second-pass status |
|---|---|
| R1 cancel vs success | Closed in code: cancellation conditionally transitions nonterminal status to cancelled; success requires null cancel/deadline, cannot overwrite terminal cancellation. Added actual DB race test. |
| R2 startup recovery | Closed for stated startup path: app awaits reconciliation before routes/admission; pending and terminal unknown cleanup included; DB recovery test preserves unknown and kills only known IDs. |
| R3 eligibility history window | Closed: matching successful fingerprints queried independently of latest100 summary window; >100-history regression added. |
| R4 log bound/stale writes | Closed for reported defect: JSON/UTF8 byte bound, monotonic step/cursor and exit guard, serialized progress-write chain; multibyte/stale-write DB test added. |
| R5 validates old visible draft | Closed: dirty draft disables check, revision/name tokens pinned, refresh retains dirty draft and save preserves whitespace. Added UI regression. |
| R6 completion eligibility refresh | Partially closed: ordinary terminal confirmed result and explicit retry refresh parent; unresolved late-create path still stops polling too early (S3-2A). |
| R7 premature repeated-preparation claim | Closed: actual task preparationState controls affirmative statement. |
| R8 integration coverage | Improved: new DB races/recovery/history/log cases and a real-API browser scenario exist; scenario dependency wiring is incomplete (S3-2B). Root must execute final suites. |
| R9 production host Bash | Closed: syntax uses observed keyless sandbox via runSyntaxCheck, no API-host Bash dependency. |
| R10 global config in task routes | Closed: route receives taskTimeoutMs dependency; strict config import removed. |

## Remaining findings

**S3-2A / MEDIUM — UI freezes an unknown cleanup outcome before a late sandbox ID resolves.** `apps/web/src/components/harness-recipe-editor.tsx:29–37` stops the interval and records the validation as notified for terminal states with cleanup `unknown` (also failed). A user cancels while create is pending; service returns cancelled/unknown, so polling stops. The retained create callback later records the ID and confirms kill, releasing admission, but the visible UI remains “очистка ожидает подтверждения”, and parent eligibility/status is never refreshed. There is no retry button for unknown. Continue bounded observation of unresolved outcomes or offer explicit status refresh; key notifications by relevant status/cleanup transition rather than only job ID. Do not endlessly poll already confirmed/not-needed records. Add cancelled/unknown→late-ID/confirmed UI regression preserving dirty editor state.

**S3-2B / HIGH — New API-backed browser configuration is split across services, so the required real flow cannot run from its advertised fixture setup.** `e2e/fixture-server.ts:80–85` supplies the synthetic asset through createApp.testPreparation; `apps/api/src/app.ts` passes it to validation/observer. But `services/harness-library.ts:33` and setDefault plus `harness-selection.ts` independently call loadPreparationConfig() from process env. Fixture does not set/write HARNESS_RUNTIME_ASSET_FILE. Thus with ordinary test env, library reports preparationConfigured=false and the browser's check buttons stay disabled; with unrelated operator env, eligibility compares the wrong asset. Use one coherent parsed PreparationConfig dependency for all consumers, or explicitly create/pass the same isolated fixture asset config to every actual path. Do not patch the browser eligibility response or seed a success. Test real save→syntax→preparation→default→task under the isolated fixture.

This also explains a product consistency risk if the operator file changes while the API is running: validation/observer use startup config while eligibility rereads disk. A shared explicit configuration snapshot avoids both problems without adding a reload service.

## Scope and evidence

No new owner bypass or source snapshot mutation found in this pass. Test-only preparation injection is guarded by NODE_ENV=test and retains real authentication/Prisma; the issue is incomplete dependency consistency, not auth bypass. Existing operator-observed identity and trusted executable-source boundaries remain accepted. No extra infrastructure, image attestation or universal secret-isolation requirement is introduced.

No tests, typecheck, live calls or product edits were performed by reviewer. The helper/runner reviewer owns its independent remaining findings. Root's final API/DB/browser/deadline/network/real recipe/artifact/cleanup results are required before any S3 acceptance claim.
