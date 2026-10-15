# S4d supplement 1 independent review — scoped operational GO after S1 closure

## S1 closure addendum

Narrow read-only verification confirms the exact correction to `sha(B.correctedRecipeFile)`, using the existing file-content digest helper. Corrected driver SHA256: `12e8161622c5acb94e2da28156d34deedeb824576b406fc309d3c810ec73a8db`. Reverting only that literal change reproduces the previously reviewed driver hash; all package artifact hashes match. No other driver delta was introduced. Deliberate draft/root execution stops remain false.

**Scoped operational GO:** S1 is closed and no findings remain from this supplement review. Root separately authorizes the proposed additional one preparation and remaining two FM admissions, retaining cumulative caps3FM/2preparations and original run1 FAIL. This is not execution or live acceptance. No tests, scripts, credentials, private env, network or provider calls were performed during closure review. Original finding and review below are retained as history.

Reviewed the entire frozen `/tmp/manus-s4d-supplement1-draft.cjs` (331 lines), supplement guard/binding, recovery script, corrected recipe, actual embedded-body fixture-check script, reused launch/no-ID/command audit boundaries and package metadata. All seven package script/artifact hashes matched at review. Product source remains `2ceedf059cab09156962e959cee8807183fa74ac`, helper `08be25b26c0fa5deccdb9cbcd5b6caee1f0f516b131934eded1b7781487868fe`.

## Concrete blocker

**S1 — HIGH operational correctness: the reviewed recipe check hashes its pathname rather than file contents.** Driver near line 61 uses `hash(B.correctedRecipeFile)`, but the local `hash(b)` helper hashes its argument bytes/string directly. `B.correctedRecipeSha256` is the recipe file-content hash, confirmed by read-only metadata comparison. Therefore this preflight always throws `ReviewedRecipeChanged` before reaching the supplement's async flow, even with the exact approved recipe. No admission would occur, but the reviewed operation cannot run. Minimal correction: use existing `sha(B.correctedRecipeFile)` or `hash(fs.readFileSync(B.correctedRecipeFile))`; refresh the frozen package hash and verify the literal fix. No product or recipe change is required.

No other concrete blocker identified in the reviewed supplement scope. Source/operational GO remains withheld for the frozen draft until S1 is corrected; root execution authorization remains separate afterward.

## Checked scope and retained evidence

The original run1 FAIL receipt is preserved. Its recorded authoritative totals are one application admission and one preparation; zero unresolved resources and all owned sandboxes absent are retained. Personal snapshot checks and staged native probe/exact48 evidence are all recorded true. This is readback of root's actual receipt, not another model probe or reviewer execution.

The supplement reuses the same explicitly bound QA owner and current check. It requires matching prior task/preparation row IDs and settled cleanup before establishing a baseline. It decodes the existing owned source bundle through the canonical decoder, checks digest/selected entries/private reference bytes and selected directive/name, and updates only the existing harness recipe. There is no registration, FM-key load/save, personal recheck or source reimport path.

Lucia session recovery queries only an unexpired session for that bound owner, creates the actual configured cookie in memory, injects it into the browser context, clears the local token value and confirms `/api/auth/me` against the owner before proceeding. No session token is placed in fixture, binding, receipt or logs. No reviewer read of credential/private-env/session values was performed.

The recipe correction is limited to the unavailable optional parser: generated JSON-syntax `config.yaml` is read with stdlib `json.loads`; the three fixed fixture names are checked as exact header lines. Both actual embedded Python bodies have positive and negative offline fixture evidence in the package; that evidence explicitly excludes shell/which/npm and guest execution. Effective cwd/env/PATH/dependency/profile checks, same source/reference bytes and exact51-byte output remain required during the actual selected task. The new proof nonce is private operational fixture data, not a change to imported source bytes.

Pre-admission limits retain prior1FM/1prep and allow only new2FM/1prep, yielding cumulative caps3FM/2prep. Both persisted rowsets are reconciled against the retained baseline after lost acknowledgements; final authoritative totals remain separate from acknowledged counters. This is an explicit bounded supplement proposal, not resetting run1 counters or replaying its failed driver.

The previously reviewed L1–L6 corrections remain: actual owned launch/env/build verification before activity; full selected/cancel V7/asset/model/context/readiness binding; selected preparation validation-ID/fingerprint/revision comparisons; false retained readbacks stop dependent admissions and cannot restore PASS; bounded repeated owned-row/SID cleanup handles late IDs and requires direct404/durable settled state. Old baseline resources are excluded from supplement cleanup.

No-ID evidence remains separate actual inputs/content signals/proof artifacts with no name/order joining. Command audit now permits only exact plain `exec`/`command` prefixes for the same PATH-resolved wrapper/argument, retaining absolute-wrapper and environment-repair refusal. Native tool bindings remain Hermes-specific. The cancellation start marker and UI interrupt flow are unchanged.

## Limits

Only read-only source/metadata inspection and this report write were performed. No scripts/tests, recovery fixture, DB/session access, credentials/private env, network/provider calls, service operations or product edits were performed by the reviewer. Memory recall completed. Root still owns separate authorization of the additional keyless preparation and remaining two application admissions, and later acceptance from actual receipts.
