# Retained QA admission review3 — interim operational component

**Paid GO remains NO.** Frozen startup SHA-256 `8088117b92a7d785ab077a91cdc252df2d474022c67e1e95825360365949f118`; driver SHA-256 `c0bf73407eeafc6bfad26e7ad2ff09f8b7a2a761ee6479ff683bf8dcd4872124`. Hashes independently verified and compared with archived review2 bytes. Binding/package match; both GO flags false, source/PIDs/native names/audit contract unset. `TaskLocalProtocolAuditNotIntegrated` now unconditionally fails before model admissions, so supplying old composite proofs cannot bypass strict N2. TASK9 integration remains pending.

No execution, DB/network/SDK/model/provider calls or source/binding edits. Only this report written; closed local QE receipt unchanged.

## Prior-condition mapping

| Prior condition | Current source disposition |
| --- | --- |
|1 process cwd/BUILD_ID | Retained fix: role-specific cwd, exact BUILD_ID and startup/source/PID/socket binding. |
|2 lifetime-mutating connect | Removed; no connect observation. Native tool-event marker is the selected seam. |
|3 catalogue/N2; O2-4 | Safely blocked unconditionally before model calls; not implemented or accepted. No composite escape. |
|4 optional native IDs | ID-free outputs allowed even when tool name absent. Native-ID-correlated count and anonymous ordered-output count separated; missing IDs never synthesized. Actual native managed names must be explicitly qualified in binding, currently null. |
|5 unknown admission; O2-2 | Core fix delivered: safe beforeIds/runtime/admittedAt persisted before POST;90s cleanup requeries unreconciled attempts, records late owned task/check and interrupts it without repeat admission. Ambiguous identity retains API. One transient-error classification gap remains below. |
|6 bounded cleanup | Known/late-owned tasks polled to terminal plus cleanup and direct404; unresolved API retained; independent finalizers preserved. |
|7 native error/order/UI | Retains port444 input/error/receipt ordering, UI readable results/source click/download, source URLs and both-domain documentation artifact checks. Temporal evidence remains temporal; task-local audit must close stricter protocol evidence. |
|8 conservation | Final old task/check/receipt metadata and event/artifact counts, migrations, FM generation, account caps/revision and main spend preserved; no byte-attestation claim. |
|9 process cleanup; O2-3 | Group membership plus PID/start timestamps now recorded, leader-dead cleanup supported for known members, absence requires group empty and port absent. Exact live-leader identity gap below. |
|O2-1 marker/hold | Terminal tool identity, marker/token in call, matching emitted ID when present, actual output token and exact exit0 now required. Separate sleep300 call after successful marker and no corresponding result required before cancellation. Product deadline/120s checks retained; no independent file/revocation claim. Native visibility qualification remains necessary. |

## Remaining necessary non-catalogue corrections

**O3-1 MEDIUM — process start identity is stored but bypassed for a live/reused leader.** `start-owned.cjs:69` validates saved member PID/start identities only if the numeric leader PID is no longer alive. If it is alive, it signals the group without matching leader start identity; `recordOwnedGroup:56` can also append current members after the original leader disappears, turning previously unknown descendants into recorded authority. Driver setup`:107` appends current members without checking the original leader start timestamp, and shutdown`:736` uses cwd/socket ancestry rather than saved start identity for the live branch. This does not implement the promised exact owned process identity consistently across leader-exit/reuse. Require original leader PID/start identity before trusting live-leader ancestry or adopting additional members; after leader loss, retain only previously proven member identities and report unknown newcomers. Never refresh identity merely because a numeric PID/group exists. Keep ownership-scoped UNKNOWN handling rather than broad shutdown.

**O3-2 MEDIUM — transient read errors permanently disable the new late-admission reconciliation.** `driver.cjs:605` excludes `ambiguous_*` attempts. At`:618`, every exception except no-row is marked ambiguous, including a temporary Prisma connection/query error. Thus the precise lost-response/resource-recovery case can get only one cleanup lookup and no further attempts during the remaining90s, even when the unique owned row later becomes readable. Only actual multiple-row/runtime/time attribution mismatches should freeze attribution as ambiguous. Record transient observation errors separately and continue bounded read-only reconciliation, preserving no POST retry and unresolved ownership at the deadline.

## Native observation qualifications still needed before GO

The marker/hold logic is materially stronger and now refuses false “marker-only” success. It can establish a live hold only for a pinned native stream that emits the terminal call before completion; a runtime that emits a combined call/result after command completion will never satisfy the no-result predicate. Qualify that exact event seam for each runtime before buying a cancellation attempt. No new sandbox/paid probing is authorized by this review. The current parser source alone is insufficient proof of when the native CLI emits its envelope.

For ID-free results, the driver explicitly counts anonymous ordered outputs rather than claiming native pairing. It still selects the first anonymous output in a call interval; this is not causal proof the output came from the managed tool if another anonymous operation intervenes. Preserve that limit; task-local server audit and native output evidence must establish the intended host call/result facts. Never silently reinterpret an explicit conflicting tool name as a managed result. Native tool-name binding must distinguish bare server catalogue names from client-prefixed names.

There is no independent marker-file read and no direct revocation observation; receipt flags honestly say so. Do not convert those absent observations into acceptance. Earlier product deadline and terminal/404 stability checks remain useful but do not supply missing native protocol evidence.

Interim result: major marker, pending-admission durability and dead-leader cleanup changes are present; two bounded operational correctness gaps above remain. Catalogue is deliberately unavailable and blocks all paid calls. Keep source/binding flags false, integrate and independently review returned TASK9 contract later, then rehash/review final frozen operational scripts. No full/native GO and no change to prior local source acceptance.
