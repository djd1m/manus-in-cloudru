# Autopilot Sol brief: pending-audit observation and final user-count verification

2026-10-20. **GO for a targeted QA-harness implementation and offline tests only. No live task, provider, E2B, readback or retry GO.** Planner/reviewer: GPT-6 Astra; coder: corporate Autopilot GPT-6 Sol. Preserve product app/audit producer, acceptance criteria, old receipts and failed attempts.

## Confirmed defect and evidence boundary

`packages/sandbox/assets/mcp-protocol-audit.ts` initially publishes `{version:1, scope:'first-completed-handshake', state:'pending', records:[]}`. It keeps handshake records in memory and atomically publishes complete only after the two successful responses seal; poison produces unusable. A readable file is therefore not necessarily complete.

Current `sameTaskObservation` in `scripts/qa/s5b-hermes-n2-next/admission-driver-v1.mjs` passes every non-null read to `requireAudit`, which requires state complete and throws AuditProtocolMismatch for the legitimate initial pending envelope. This is a source-confirmed lifecycle mismatch. Root reports actual r3b refused approximately six seconds after POST before the first tool_call, and the task later completed, but the original observed audit bytes were not retained. **The actual r3b cause remains UNKNOWN**; timing is consistent with this bug, not proof that pending caused that particular refusal. No retrospective acceptance or paid retry follows from repairing it.

## Minimal implementation contract

Extend the existing bounded audit validation path to classify **validated pending versus validated complete**, avoiding a parallel permissive parser. Preserve Buffer/type/size/JSON bounds. Pending is accepted for waiting only when it is a plain envelope with exactly version/scope/state/records, version1, scope first-completed-handshake, state pending and an empty array of records. Reject added fields, failure fields, nonempty/partial records, wrong version/scope/type and malformed JSON; current producer never persists partial pending records.

Complete must still pass every existing strict predicate: exact two ordered initialize/tools-list responses,200/jsonrpc/id shape, protocol2025-11-25, exact server/tools/schema and reviewed result digest b60d1552…. No fallback to a different protocol/digest or learning expected hashes from observed output. Unusable and unknown states remain immediate failure; never poll them as pending or report their arbitrary failure text. Preserve existing safe refusal classifications where suitable; any new classification must be a fixed enum.

In sameTaskObservation:

- Null/missing read remains not_published. Valid pending marks pending, leaves original/copy unset and proceeds through the existing outer loop/cadence. It must not perform a post-seal reread, copy operation or assign the accepted original.
- Only validated complete enters the existing sealed reread equality check, copy and copy-equality path. Complete followed by pending/changed bytes on the sealed reread still refuses AuditChangedAfterSeal; do not downgrade that to waiting.
- Use existing `AuditWindow.mark` states for not_executing/not_published/pending/complete as applicable. Complete means validated audit bytes, not whole-task acceptance. Retain a bounded safe state/counter summary in observation/failure evidence using the existing receipt/stage mechanism; no body, IDs, arbitrary failure text, keys, paths or response content. A state change plus counters is sufficient; no new logging subsystem.
- Preserve witness sampling and12-probe refusal behavior. Pending processing must not skip the witness-limit check, extend the product deadline, spin without cadence or reset the observation window.

Limits remain exactly the existing AuditWindow: admission120seconds clamped to original task deadline,3second cadence, at most40polls/40original reads/81handle ops. Existing reserve accounting remains authoritative: pending consumes its normal discovery/read allowance, **zero extra seal/copy operations**. Witness reads and seal/copy reserves may exhaust the shared81-op budget before40polls; do not promise40 successful reads or increase caps to force completion. Exhaustion, task end, ownership/deadline drift or unknown transport remains failure.

## Required meaningful offline tests

Exercise the real observer/driver with synthetic clock and IO boundaries, not a mock that bypasses classification. Use an exact producer-shaped initial pending fixture and existing strict complete fixture; if cheap, derive the initial envelope using the real audit producer in a disposable local test directory. Never connect a real guest or provider.

1. Pending→pending→complete: cadence advances normally, witness rules continue, then one seal reread and one copy; accepted audit digest/bytes are those of complete. Assert no reread/copy during either pending observation and that pending was recorded as waiting, not accepted evidence.
2. Persistent pending: fail at the earliest existing deadline/poll/read/handle/witness bound, with no copy and no accepted original. Include original product deadline earlier than120seconds; assert bounds, not an invented fixed40-read total.
3. Unusable: immediate safe refusal, no additional audit poll/copy. Pending with wrong scope/version, extra fields, nonempty records, failure field, bad records type, malformed JSON and oversize bytes must also refuse rather than wait.
4. Foreign/malformed complete, wrong protocol, wrong catalogue digest and invalid IDs retain existing failures. Valid complete followed by changed/pending sealed bytes refuses before copy. Existing complete-first success stays green.
5. Missing→pending→complete retains null behavior, safe state progression and unchanged total budgets. Add an exhaustion-edge assertion proving no extra transport operation is dispatched after the available budget/cutoff.

Use disposable filesystem fixtures only. Do not fabricate operational receipts or change real r3b history. The driver may record a synthetic task attempt in a test fixture; that is not authorization for another real POST.

## Delivery and independent review

Expected narrow diff: admission-driver plus focused observer/driver tests, and only a small evidence-schema/test adjustment if genuinely needed for the safe summary. Do not alter audit-window limits, audit producer, native protocol/catalogue pins, provider budget, task lifecycle or acceptance gates. Keep source-map/closure pins coherent through the established packaging process; new QA source bytes require new reviews before any later private binding can consume them.

Run focused offline admission-driver/audit-window tests and the applicable existing QA-harness suite; report exact source SHA/results and distinguish fixtures from real acceptance. Independent Astra must review classification completeness, pending→complete sequencing, all budgets/copy reservations, witness interaction and failure evidence before source GO. Reconcile relevant documentation and run docs:check after tested changes. No docs:record/live acceptance claim based solely on this fix.

## Additional confirmed verifier defect: stored user-task count

Scope amendment,2026-10-20: also repair `finalConservation` in `scripts/qa/s5b-hermes-n2-next/admission-v1.mjs` and its focused tests. Independent source inspection confirms it hardcodes before15/after16 user rows, while its existing synthetic fixture mirrors those numbers. Root's subsequent read-only diagnostic against the pinned historical projection reports **22 total tasks =17 user +5 validation**, and after the one new task **23 total =18 user +5 validation**. Root reports every other conservation predicate true; the hardcoded counts alone produce FinalConservationMismatch. This is a second QA-verifier defect, not a product/accounting defect.

The actual r3b refusal occurred earlier in audit observation. The final verifier would have blocked later even if audit passed; do not rewrite history to say it caused the observed early refusal, or infer full N2 acceptance from a diagnostic final-conservation pass. Original audit cause remains UNKNOWN.

Minimal change: derive baseline user count from the already pinned/validated `before.tasks`; require after-user count exactly baseline+1 and explicitly require the sole newly admitted task's purpose==='user'. Preserve exact22→23 total tasks,5checks,8→10receipts, settled/active/open-receipt checks, exact old task/event/artifact/receipt/settings/FM/migrations/main/account equality, owned new task ID/owner/completed/cleanup identity, one search receipt plus one fetch receipt and spent5/5. Do not replace15/16 with hardcoded17/18, weaken historical equality or rebase the pinned projection. Keep the authorization/attempt counter concept distinct from the number of persisted task rows by purpose; do not infer a new operational allowance from either count.

Required offline regression: realistic sanitized baseline with17 user+5validation and a new owned completed/cleaned-up user task passes when all other predicates hold. This test must fail on old15/16 code. New task with validation/other/missing purpose fails, including when aggregate counts are otherwise arranged to look plausible. Mutating any old task purpose to offset the new wrong purpose must fail old-history conservation. Retain existing wrong receipt ownership, old-event mutation, active/open-receipt and main-drift negatives. A second valid baseline distribution may verify the rule is relational rather than another magic count, without changing operational pinned22 history.

Independent Astra final review must cover both fixes and their interaction in the real offline driver path. This adds only admission-v1 and its tests to the expected narrow scope; no product changes, baseline edits, allowance reset, retrospective acceptance or new paid retry are authorized.
