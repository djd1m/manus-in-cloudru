# First keyless full-CLI run — independent failure diagnosis

2026-10-18, GPT-6 Astra. **PLAN-GO for a minimal offline observability repair and causal tests. NO-GO for automatic resource retry or paid Hermes N2.** No E2B/model/provider/DB/API call, script/test/process execution or product edit performed by reviewer. Only existing receipt/source/hash inspection and this report write.

## Actual evidence and limit

Exact executed driver remains9f3cfc0551db4f745d70b124b10a5e9b090aebc399eb46f293c3f8ac21d98ddc; watchdog0fe5b287653ef0eafa97e7553fef4ea3c67af81b7522dd5fd628d3a5970885c5, independently recomputed. Driver `/tmp/manus-s5b-hermes-fullcli-package/receipt.json` records one known owned sandbox i5enm2mju06poibiqulfl, installedSourceVerified=true and canonical workspace preflight returned. Twelve selected software files were accepted by the bound driver; this is not whole-image attestation.

Driver began09:59:58.683Z; old relay at10:00:01.196Z, old full CLI at10:00:02.330Z; stopped with FakeModelOrGuestControlUnqualified, controls[], finished10:00:13.919Z. No new-control phase exists. SDK kill returned, DELETE404 and GET404 are recorded; root separately reports independent owned controlGET404. Watchdog childExit0/notTimedOut in15.658s, readbackRequired=true and driver status FAIL_CONTROL_INCONCLUSIVE. Exit0 is process completion, not qualification; old control was not accepted and green was never observed.

Receipt counters state zero app admissions/real FM/TinyFish/provider calls. Root reports retained QA remained20tasks/5checks/6completed receipts/spend3/3; this reviewer did not requery DB. This keyless resource is a consumed diagnostic attempt with retained failure evidence, not a successful F2 or a free automatic retry.

## Which boundary failed

`qualify-full-cli.mjs:290–303` has already completed the guest SDK command, parsed guest JSON, decoded bounded canonical Base64, run every stdout record through production parser and normalized native tool-name arrays before the failing guard. Consequently the observed error is not GuestCommandFailedOrOversized, GuestControlJsonMalformed, GuestRawStreamEncodingInvalid or a thrown parser binding failure. The returned status had to be CONTROL_PROCESS_OBSERVED for decodeGuestResult to return. This does **not** mean native stdout was clean: classifyStreams reports invalid records as counters and may return normally.

The combined guard at298–303 refuses any of:

- fakeModel control mismatch, missing/noninteger request count, request count<1 or>6, unsupported stage;
- nonnull fakeModel.failureClass;
- CLI timedOut or outputOverflow;
- fakeServerStopped not true;
- realProviderKeyPresentInChild not false or productLauncherExecuted not false.

Under the frozen guest source, model.control/stage and the two scope flags are produced deterministically. A normal returned guest object therefore makes requestCount0/>6, fake HTTP fixture failure, stream overflow or incomplete fake-server shutdown the more plausible branches. The approximately11.6s run-to-finish interval is shorter than the intended30s CLI limit, so whole-control timeout is not supported by elapsed evidence. **These are narrowed candidates, not identification of the actual failing branch.** No recorded flags/counters exist to select among them, and no raw stdout/model behavior should be inferred.

The guest's actual CLI exit code was also available but discarded before persistence. A native startup refusal with zero fake-model requests could satisfy this generic failure even if its stderr explained why; no such content is retained, so its cause is unestablished.

## Observability defect, not a new diagnosed product cause

Safe summary construction and `receipt.controls.push(safe); save()` occur only at318–325, after the guard and audit-readback. The failure skips both. Thus the exact fields needed to distinguish model request rejection, no request, output overflow, native parser state and fake-server cleanup are lost. Raw streams were correctly not persisted and the sandbox is deleted; this report cannot reconstruct their bytes from metadata.

FakeModel HTTP handler further reduces every FixtureError to the class string `FixtureError`, discarding which fixed invariant failed (UnexpectedRequestField, CatalogResultMalformed, ToolResultCorrelationMismatch, etc.). Even moving only the current summary before fail would remain insufficient to diagnose an unsupported legitimate request/schema. Do not “fix” this by accepting any request, ignoring failures or weakening red/green expectations.

## Minimal offline repair specification

1. Create one in-progress **sanitized** control record before executing the old/new guest command, with accepted=false and known control label. Save after each observation stage; qualification still requires explicit accepted=true for both controls and owned cleanup404.
2. Immediately after guest JSON/stream classification, persist bounded validated diagnostic fields **before the common refusal guard**: guest status/exitCode; timedOut/overflow/serverStopped and explicit child-scope booleans; model request/tool counts, stage and failure code; stdout/stderr byte counts, nonJSON/known-warning/unknown/production-parser-error counts and parser terminal state; recognized native tool names plus foreign count; safe host-frame counts/revocation status. Audit state remains not_observed until its own readback. Never spread raw `result`, native event payload, request/response, prompt, headers, Base64, env or credential into the receipt.
3. Compute an explicit fixed-name violation list for each guard subpredicate (e.g. model_no_requests, model_request_budget, fixture_request_rejected, cli_timeout, stream_overflow, fake_server_not_stopped, scope_flag_mismatch). Persist that list before throwing the unchanged fail-closed control error. Preserve distinctions between missing/malformed field and legitimate zero. Clip or null invalid numeric values with an accompanying shape-failure flag; do not let untrusted strings become error classes.
4. Make fake-model diagnostics retain only an allowlisted **static rejection code**, not exception message/body. FixtureError may carry a code from the closed set already raised in source. Unknown exceptions map to UnexpectedFixtureError. Optionally add method/path classification (expected_chat, other, malformed), body-key unknown **count**, and content-type/stream mode enum; never persist unknown key/value strings or URLs/headers. GET/unsupported methods must also set a safe failure code. Preserve the exact existing request limits and state machine.
5. Record fixed-stage failure safely even if parsing/decoding/classification itself throws; add the sanitized known failure name and keep accepted=false. Continue unchanged relay stop/port closure, sandbox cleanup and watchdog readback requirements. Never suppress errors to reach green.

Use a new frozen package/revision/receipt path or immutable archived predecessor with fresh receipt guards; do not overwrite the executed failure receipt or retroactively add invented counters. Rebind exact driver/fake-model/helper hashes and watchdog driver/package hashes after repair. Product source and selector/digest remain7a5687; no product code change is justified by this generic diagnostic failure alone.

## Required causal offline tests

Execute extracted/refactored **actual** predicate/serializer with synthetic guest results and a fake receipt sink. For every subpredicate, prove the intended fixed diagnostic is persisted before fail, accepted remainsfalse, no next green control starts and cleanup paths remain reachable. Cases include requestCount0,>6, malformed count/stage, each static FixtureError category, timeout, stdout/stderr overflow, fake-server shutdown false, scope mismatch and decoder/parser failure. Positive valid old/new fixtures retain their existing acceptance behavior.

Use synthetic sentinel prompt/header/key/Base64 and unknown text in each input; assert none appears in serialized diagnostic, including unexpected exceptions. Verify all real stdout records still feed the unchanged parser, known old warning remains labeled poisoned, and green requires structured terminal success. Include offline HTTP transport tests against synthetic local requests if needed, without Hermes/E2B/model provider; do not claim FakeModel.decide-only tests establish actual CLI request shape. No resource is necessary for this observability repair.

## Separate next resource decision

A second keyless attempt is **not authorized here**. After the offline repair/tests and exact-byte review, root may assess one fresh bounded diagnostic on the same existing selector with unchanged one-create-per-run TTL120/host180/work100/two30s controls and actual external watchdog. It must retain this first attempt as inconclusive, preserve cleanup evidence and not increment app/provider budgets. One more resource can be justified only because missing safe subpredicate evidence prevents diagnosis and the exact pinned CLI is unavailable locally—not as a blind retry or speculative product fix. No replacement loop or new VM/image/install follows.

Before that decision, consider whether offline request/schema/source analysis can expose a concrete mismatch using already pinned source; if so, test it locally first. Any broader fake protocol support needs source-grounded positive/negative tests and independent review, never arbitrary permissiveness. Future result still has direct-CLI/launcher-equivalence scope limits and cannot by itself grant paid Hermes N2 or release acceptance.
