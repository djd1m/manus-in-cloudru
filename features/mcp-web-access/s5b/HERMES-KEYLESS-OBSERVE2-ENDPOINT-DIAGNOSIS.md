# Second keyless diagnostic — endpoint refusal analysis

2026-10-18, independent GPT-6 Astra. **PLAN-GO for offline fixed-enum HTTP ordering/diagnostic correction and source-grounded tests. NO-GO for blindly changing accepted endpoints, another automatic resource or paid Hermes N2.** No E2B/model/provider/DB/API call, script/test execution or product edit performed; existing receipt/source reads only.

## Actual facts

observe2 receipt records one known sandbox, old accepted=false at common_guard, sole violation fixture_request_rejected. Safe returned fields: fakeModel requestCount1, stage first, failureCode UnexpectedEndpoint; CLI exit1, no timeout/overflow, fakeServerStopped=true; three stdout records including one exact allowlisted old unknown-toolset warning, no unknown nonJSON, parserInvalid1/parserAgentError1/terminalfailed. No managed native calls or host frames. Audit remains not_observed because common guard refused before audit readback; do not describe that value as an observed absent/pending audit. Green did not start.

Driver ended FAIL_CONTROL_INCONCLUSIVE with SDK kill/DELETE404/GET404. Watchdog childExit0/no timeout/readbackRequired=true is process completion only. Root reports independent ownedGET404 and unchanged QA20tasks/5checks/6receipts/spend3/3/open0; reviewer did not perform those readbacks. Accepted3N1/Codex/OpenCodeN2 and the app allowance remain unchanged.

## A Chat Completions path mismatch is NOT established

`fake_model.py:238–239` raises UnexpectedEndpoint for POST path unequal to exact `/v1/chat/completions`, before body parsing and `state.decide`. `do_GET:266–269` assigns the same code for **every GET**, irrespective of path. `requestCount` increments only inside decide, whose successful first-stage decisions immediately change stage away from first. The fixture preserves the first failure code once nonnull.

Therefore the observed requestCount1 establishes at least one POST did reach the currently accepted Chat Completions endpoint and enter decide. That POST did not complete a first-stage decision (stage stayed first). UnexpectedEndpoint is not raised inside decide; thus there was also an endpoint-rejected request (GET or another POST), and first-error latching can hide a separate later decide rejection. Serial HTTPServer processing supports a first endpoint rejection followed by a failing expected-path POST as a plausible sequence. The exact ordering, HTTP method, rejected path class and later rejection code were not retained, so they are not proven. Do not identify an unknown raw URL, query string, credential, alternate path or model behavior from this receipt.

## Pinned source/config consistency

`guest-fullcli.py` stages provider `api=http://127.0.0.1:<owned-port>/v1`, transport chat_completions, custom:cloudru_fm, dummy key and synthetic model. Pinned `runtime_provider_custom.py:68–69,138–168,546–548` lifts that api field into base_url, preserves the selected custom transport and strips only trailing slash in named runtime resolution. Pinned ChatCompletionsTransport.build_kwargs describes building chat.completions.create kwargs and does not itself provide evidence of a different route. Standard local Chat Completions target is therefore consistent with `/v1/chat/completions`, and the observed decide entry confirms that this target was reached at least once.

The available selected source does not prove whether this CLI also issues a legitimate discovery/health GET, nor its exact route, before generation. `discover_models:false` in the staged profile is not proof that every startup subsystem refrains from all GETs. Do not remove `/v1`, append another prefix, accept all paths or allow GET indiscriminately. Any additional supported route requires its exact pinned caller and semantics, then explicit positive/negative tests.

## Minimal offline-only observability correction

1. Keep current endpoint/body/state-machine acceptance unchanged until concrete evidence warrants a narrow supported route. Add a bounded request-observation journal to the fake HTTP handler **before** routing rejection, retaining fixed enum method, fixed enum path class, ordinal, stage-before/stage-after, static rejection code and decision-entered boolean. Use known literal route classes such as chat_completions, models, root, other/malformed; no raw path/URL/query/headers. Query-present can be a boolean; it must not silently normalize an otherwise rejected URL into acceptance.
2. Preserve first failure for compatibility, but add bounded later static-code counts/journal so an initial GET cannot hide a second expected-POST validation failure. Record requestCount separately from all-HTTP request count. Limit journal length and counts; overflow records a fixed truncation/failure condition and cannot qualify. No unbounded raw request logging.
3. If needed, add safe request-shape predicates (model_matches_expected, messages_shape_valid, tools_shape_valid, unknown_body_key_count), never body values/model name/unknown keys or payload excerpts. These can distinguish a bad synthetic model identity or provider-profile extras without exposing content. Restrict all error codes to the existing fixed source list.
4. Host serializes this validated enum/counter journal before refusal, preserving accepted=false and preventing green on old failure. Retain raw-stream prohibition, every-record production parser, budgets, relay lifetime, private paths, one-create/late-cleanup/GET404 and external watchdog controls. Freeze new package/driver/watchdog hashes after review; preserve both prior attempt receipts verbatim.

## Causal offline tests before any new resource

- Correct fixed synthetic POST to exact chat endpoint enters decide and progresses stage; existing old/new positive state machines still pass.
- Synthetic GET of each recognized route class is either refused under current policy with its exact fixed code, or—only after pinned source proof—handled by an explicitly justified new route. Wrong POST path, trailing/query/encoded variants and unsupported method remain refused.
- Sequence GET rejection→correct-path POST with a different deliberate decide failure produces two ordered safe observations and both fixed codes, while first failure remains UnexpectedEndpoint. This reproduces the information-loss mechanism without alleging it is the actual historical sequence.
- Exercise requestCount0/1 versus total HTTP count, invalid request shape, journal bound, unknown route/method, sentinel URL/query/header/body/key content and arbitrary exception text; assert none survives serialized diagnostics.
- Compare any proposed route support to exact pinned caller code and use legitimate response schema plus negative controls, not “accept any endpoint so test advances”. No product change is justified solely by the current diagnostic.

## Additional keyless resource decision

A third **single** keyless attempt could be justified only after the offline journal repair/tests and new exact-byte watchdog/package review, if pinned offline analysis still cannot establish the actual request sequence. The concrete remaining diagnostic gap is method/path-class/order and subsequent refusal hidden by first-error latching; it is not lack of retries. Use the same existing image, no new VM/install, one create, unchangedTTL120/work100/host180, two serial≤30s controls, zero real model/provider/app calls, no automatic replacement. Retain this as a new instrumented attempt with first two inconclusive histories and independently settled cleanup.

This report grants no resource execution now. If offline pinned-source inspection establishes a concrete fixture mismatch first, repair/test that exact mismatch before deciding whether another resource is needed. If the next old control fails, preserve its journal and stop; do not proceed green or start a fourth resource automatically. Direct-CLI-versus-wrapper F2 boundary remains unchanged.

## Stdout interpretation

The current controlled old invocation reproduced the exact pinned English unknown-toolset warning class while the production parser correctly latched failure. This is fresh reproduction evidence for that control. It does **not** recover or uniquely identify the discarded nonJSON bytes from the earlier paid Hermes task. No parser suppression or retroactive N2 acceptance is justified. Hermes N2 and full product F2 remain open.
