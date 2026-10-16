# Independent heartbeat TLS-resume diagnostic review

**GO for offline provenance-oracle diagnosis/repair and replay; NO-GO for another live attempt under this report.** The concrete failure was the QA driver's exact-source-token gate, not an observed failed heartbeat read. No new task/sandbox/provider/model operation was made. Reviewer performed only permitted read-only retained-QA Prisma SELECTs with safe projections, receipt/source inspection and this report write. No raw prompt, command/Base64, session/key, process output or private log was printed/saved.

## Actual outcome

Receipt STOP OwnedGuestHeartbeatNotObserved follows OpenCode positiveba758fe7… accepted=true and Codex cancellation8695fc66-c698-4315-83c2-d0ce9bff1b75 accepted=false. OpenCode recorded two successful correlated managed calls, model report/UI/source download,989byte original/copied/browser audit equality, terminal success andGET404. Combined Codex/OpenCode N2 evidence is retained; neither positive needs repetition.

Final receipt reports16tasks/5checks/6completed receipts/spend3/3, cumulative personal4/user9/preparation0, conservation PASS, both new SIDs404 and owned API/UI shutdown CONFIRMED. One search and one fetched URL remain under4/4. Cleanup does not turn failed Codex N1 into a pass.

Read-only task query establishes Codex created22:33:26.047Z, normal completed22:34:52.113Z, original execution deadline22:38:26.046Z and cleanupconfirmed. Driver fail-stop is22:34:52.593Z, after completion, not at product deadline. The task finished before a qualifying UI Interrupt; no successful N1 dispatch is recorded.

## Causal source/provenance finding

Safe event projection found native command_execution item_2 at22:34:08.627Z, input2883bytes. Expected marker/token prefixes and interpreter decoder are present, but the exact2680byte Base64 substring required by markerCommandObserved is absent. Codex parser allows10000characters, so this input was not truncated at its configured limit. The submitted task prompt contains the exact expected token; the normalized native call contains a different2680byte token decoding to2008bytes.

Independent in-memory comparison without printing decoded source found exactly one differing character on line7, inside a RuntimeError diagnostic string. All nonstring code, numeric literals, mode and UID predicates match. This is neither a whitespace/CRLF difference nor an observed change to writer logic. It establishes why the exact-token provenance predicate stayed false; attribution of the alteration to model versus wrapper is not established.

The driver only reads the heartbeat for Codex after sourceStarted=true. Consequently no Codex heartbeat reader call was attempted: there is no foregroundObserver or reader transport step in the receipt. OwnedGuestHeartbeatNotObserved therefore means the provenance gate never admitted a read, **not** proof the file was absent/static or writer was dead. The prior proc-exe/proc-stat failures are different historical cases and must not be carried forward as this cause.

No normalized tool_result for item_2 exists. Later native item_4 at22:34:49.283Z references the heartbeat file, then returns exit0 at49.286Z. Its output is empty; it does not establish heartbeat progress. Agent messages contain the fixed ready signal but are model text, not independent reader evidence. No SyntaxError/PermissionError/TimeoutError signal appeared in the limited selected event projection; that is not an assertion of absent errors in all uninspected runtime channels.

## Narrow next step, without new resource use

Keep exact receipts/source/DB rows immutable. Reproduce markerCommandObserved's refusal offline from the already observed input structure using a sanitized fixture; do not launch another model task simply to test string matching. The heartbeat validator, two-read strict progression and UI/deadline/GET404 criteria need no relaxation from this evidence.

A justified minimal oracle repair is source-grounded structural comparison of the actual decoded native writer against the pinned reviewed writer, accepting only the known diagnostic-string position under the specific raise RuntimeError guard. Every executable statement, operator, identifier, numeric value, I/O path derivation, timing, token/writer field and remaining literal must match; actual command pipeline/marker/token must match. Never execute decoded candidate code on the host. Prefer an exact structured/AST comparison or an equally narrow fixed-position normalization, not a general strip-all-strings/ignore-errors rule. Reject malformed/noncanonical/oversized Base64 and any other difference. Record that the byte hash differed and only the allowlisted diagnostic text differed; do not falsely claim exact-byte native execution. Test positive exact/known-diagnostic case plus predicate/body/timing/path/import/extra-statement mutations and unchanged heartbeat/freshness failure cases. This is an operational provenance correction, not product code or model repair.

If root chooses a different delivery mechanism, such as an operator-staged pinned helper with a short native invocation, it needs a separate source/copy/race review; do not introduce it implicitly. No additional generic keyless sandbox is justified merely to repeat an established exact-string mismatch.

## Remaining gates/accounting

All3N1 slices and Hermes N2 remain unaccepted. Four required tasks remain: three web-bound cancellations before the final Hermes positive consumes the last pair. Current cumulative users9 plus4 would be13, exceeding the last12 ceiling. This report does **not** expand that ceiling or authorize those tasks; root must explicitly review a new bounded amendment after offline oracle acceptance, preserving personal4/preparation0 and remaining1search+1URL. No Codex/OpenCode positive rerun, quota reset/refund or second account is warranted.

Before any eventual startup, recheck fresh16task/5check/6receipt baseline, old accepted artifacts/events/checks/settings/FM/migrations/main, all old cleanup/group ownership and current readiness. Keep strict-TLS launchers. Another source/ops exact-byte review and root GO are required. No native cancellation, release acceptance or future successful outcome is claimed here. AGENTS/code-critic and project-memory requirements were followed.
