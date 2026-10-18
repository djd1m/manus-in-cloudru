# Fourth keyless diagnostic: post-completion request

2026-10-18. Independent Astra read-only diagnosis. **Offline investigation GO; no fifth sandbox authorization, no green/F2/native acceptance.** Product code remains untouched.

The actual receipt is FAIL_CONTROL_INCONCLUSIVE. Five exact negative capability GETs were handled without failures. POST6 streamed with medium reasoning, passed all recorded body-shape checks and moved first→catalog. Actual native tool_search and its result were observed once. POST7 streamed with medium, passed shape checks and moved catalog→done. The fixture found no managed pair in the returned catalog and produced its negative-control final answer. Managed catalog/search/fetch remained false/zero.

POST8 was nonstreaming (stream omitted), arrived after done, matched the synthetic model and had no unknown top-level fields. Its reasoning value was classified only as invalid, meaning outside absent/medium; the actual value is not recoverable from this journal. It was rejected with RequestBudgetExceeded. CLI exit0, no timeout/overflow; host parser retained the single allowlisted old-selector warning and a failed terminal. Green never started. Root independently confirmed owned GET404 and reports retained QA20tasks/5checks/6receipts, spend3/3/open0.

## Established cause versus inference

`fake_model.py:212–215` combines requests>6 and stage==done under one RequestBudgetExceeded code. Actual count3 does not exceed6: this rejection is caused by the completed-stage guard. It occurs before the fixture validates reasoning. The host independently flags reasoning_effort_invalid from the safe observation. Thus neither a true six-request budget overrun nor a main-chat reasoning rejection is established.

The current fixture models only the principal chat state machine and prohibits every later request. Pinned Hermes explicitly supports a later auxiliary request:

- `agent/turn_context.py:230–259` defers title generation when sharing a self-hosted route.
- `agent/title_generator.py:160–176` enables title/model-upgrade defaults;182–207 classifies custom/self-hosted routes for deferral.
- `agent/turn_finalizer.py:598–601` starts the deferred title upgrade after the main answer.
- `agent/title_generator.py:515–530` calls the auxiliary title task with reasoning disabled; the pinned custom profile maps disabled reasoning to none.
- `hermes_cli/oneshot.py:63–65` waits for title upgrades when collecting auxiliary usage.

This source path strongly explains a nonstreaming, non-medium request after the main final answer. It is not a byte-level identification of POST8: the journal does not encode auxiliary task identity, exact reasoning enum or response-format class. No product defect is proven. The test harness has a demonstrated unsupported post-completion request and a source-qualified likely title-generation compatibility gap.

## Evidence that may be retained

Revision4 now proves the exact five-probe sequence in the installed CLI, two accepted medium chat requests, real tool_search execution/result, and absence of the managed pair for the old selector. Preserve these observations without changing accepted=false or retrospectively clearing violations. The old warning/parser failure is already an expected negative-control observation; exit0 does not cancel it. Nothing in this run proves the bare-selector green discovery/callbacks, so green cannot be inferred or executed retroactively without a new resource. Existing source/unit evidence is not a substitute.

## Bounded next offline path

1. Reproduce the pinned title-generator→auxiliary client→custom profile→OpenAI2.24 serializer flow with synthetic state and MockTransport. Keep all payloads in memory; assert only structural categories and output shape. Demonstrate the deferred timing and no extra tool/MCP activity. Do not assume none or title identity solely from the receipt.
2. Preferred fidelity-preserving correction: separate one explicitly qualified auxiliary-title exchange from the main chat state. Require its exact pinned structural contract, no tools, expected synthetic model, constrained disabled-reasoning encoding, expected response-format schema and a fixed in-memory source-derived request classifier; emit only a static title response. Keep the main state done, search/fetch counts unchanged, and count the auxiliary exchange within the existing global six requests/control. Repeated, pre-completion or unknown post-completion requests must fail. Do not accept arbitrary nonstreaming requests or add none globally to main-chat reasoning.
3. A narrower alternative is the documented `auxiliary.title_generation.model_upgrade_enabled=false` setting in the diagnostic profile. It skips only the model title upgrade while retaining the derived title. This is an explicit diagnostic deviation from product defaults and must be declared; it cannot improve the wrapper-equivalence/F2 claim. Choose it only as a scoped selector test, not silently as full product qualification.
4. Add causal offline tests for old main final plus one qualified title exchange; new main search/fetch/audit sequence plus title within unchanged total budget; unknown/repeated auxiliary requests; wrong reasoning/format/model/tools; main post-done refusal; malformed/sentinel non-disclosure; all original strict probes and state-machine negatives. Split completed-state and numeric-budget error codes for honest diagnosis. Record exact source and SDK hashes.

Stop if the actual pinned auxiliary request cannot be reproduced, if discrimination needs arbitrary prompts/unknown data persisted, if another auxiliary call requires budget expansion, or if main callback/terminal predicates must be weakened. No new resource should be proposed until this offline sequence is understood and its final package independently reviewed. A future fifth attempt would require a separate decision; this report supplies none.

No tests, sandbox, model, provider, DB or network calls were executed by this reviewer. Only this report was written; dz recall consulted. Paid acceptance and direct-CLI partial F2 limitations remain unchanged.

## Can a later package avoid repeating RED?

**Current contract: no automatic substitution.** The frozen qualifier requires two accepted controls in one sandbox, and attempt4 records old accepted=false. A later green-only run cannot satisfy that unchanged oracle. Do not alter the old receipt or acceptance map to manufacture conformance.

**A prospective, explicitly reviewed contract amendment could reuse a narrower RED observation.** Attempt4 independently shows the old selector warning, actual tool_search/result, no managed pair and no managed callbacks before the later post-done request. The auxiliary request cannot retroactively create a managed catalog in that earlier exchange. These facts are useful negative-selector evidence even though the entire diagnostic failed. They do not establish a fully accepted old control or that the later request was definitely a title request.

If avoiding a repeat is desired, first prove offline that the later auxiliary exchange is independent of main catalog/filter outcome, then define a new composite claim: preserved historical RED main-turn observation plus fresh GREEN. Bind the two to identical product/asset/pinned CLI/profile/SDK/relay identities, synthetic model, tools and parser; read back installed identities in the new sandbox. Enumerate every fixture/config difference and show none changes selector discovery. The composite oracle must verify old tool_search/result and absent managed catalog/callbacks directly, not merely copy a previous verdict; green still needs actual managed discovery, both callbacks, audit, structured successful terminal and cleanup.

The tradeoff is loss of same-sandbox environment control: different process/filesystem instances and any fixture repair become extra possible confounders. Exact immutable image/software/profile bindings and fresh isolated profiles can reduce that risk, but cannot be described as a paired same-sandbox experiment. Such reuse is methodologically defensible for the narrow selector claim if the independent planner/reviewer explicitly accept this change before execution. It does not close wrapper F2, native paid acceptance, or authorize a fifth resource. Until amended, retain the original paired-control requirement.
