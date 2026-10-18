# Independent exact-byte review: title auxiliary revision5

2026-10-18, Astra. **GO for exactly one fifth keyless sandbox through watchdog5 after explicit root execution binding.** No automatic sixth attempt, paid/native admission or F2 acceptance. This is a bounded diagnostic GO, not evidence that it has run successfully.

Compared observe4→observe5 source and read the pinned title replay, safe serializer, guest metadata and offline receipt. Independently ran two offline tests: pinned-title-aux-replay-test.py using /tmp/s5b-openai224-venv/bin/python, and control-diagnostic.test.cjs using node. Both exited0/PASS. The former uses only MockTransport and a local fake HTTP server; no real provider or sandbox. Other suite passes are author-recorded, not independently rerun here. dz recall consulted.

## Frozen SHA256

| File | Independently computed SHA256 |
|---|---|
| driver | f3fbab141fd413ae7d23a1062b629f9e48515031ae8c8e5e0ae0c993699ffc41 |
| fake_model.py | 63d1147982f4a18c9f8534a5d232bb0e74c58a3f3a7cf184df527779335da8b4 |
| guest-metadata.py | 8dfb70e040768f4268ef9b656cc8c0daef442b1d22b5e1b9d75078ce09a720e3 |
| control-diagnostic.cjs | 5e6f219ae72e728cc9ba08ff43232a968db246d5945bec0c642fecaba57c874a |
| causal replay | d1c792ef48b8856a116420f1af3ee5222cf3c2636c4bf125f61886bcfd5e8401 |
| driver package | e1893f84e4807cdbde4383919d6d144d3810073e59ba7fe62f277d169bb25ee7 |
| binding | aed32f051ac8b184aa45fb1f271b39acf4741dba850c0797b8ac29020bbd9c8c |
| watchdog | 3b2863526df231fda16d6762e9787fe339a7dbf1aa2b4059d4b510a6055f2542 |
| watchdog package | 33dbec945347aaf34e260328346fe61c18ca27470691895856ae7f6d51aa3a99 |

Both roots0700; new receipts absent; package/resource/watchdog/binding GO flagsfalse and driver watchdog confirmationfalse. Local manifest file hashes resolved to package files; the public title prompt hash is separately verified by the successful causal replay's exact signature assertion.

## Causality and strictness

Pinned generate_title is executed from its original AST, with unrelated collaborators isolated. It produces title_generation, disabled reasoning, exact system/user messages and JSON schema. Actual pinned custom-profile method projects disabled reasoning to none. Original _forwards_max_tokens confirms this custom route omits the512 call-level token argument on the wire. Real OpenAI2.24 serializer produces model/messages/reasoning_effort/response_format, and its real local HTTP request receives the deterministic title response from the fixture.

This is meaningful component-level proof, not execution of the complete auxiliary-client graph: the replay assembles the final SDK call from captured arguments and profile output; unrelated profile/cache/transport collaborators remain isolated. Read the actual auxiliary_client._build_call_kwargs6736–6795 to confirm those projections and body merging. Pinned deferral predicate is executed; finalizer/oneshot ordering is source/static checked. No historical POST8 identity is inferred.

The fixture accepts at most one title only after main stage done, within the unchanged six-request cap. Signature requires exactly four top-level keys, exact synthetic model, none reasoning, exact session-title schema, exact public system-prompt SHA, two exact role/content message shapes and a bounded nonempty user string. It rejects tools, stream fields, extra fields, wrong prompt/schema/model/value, repeated or premature auxiliary requests. The response leaves main stage done and managed callback/catalog counts unchanged. Main chat still rejects none. Numerical exhaustion and post-done errors are now distinct.

The independently passed causal test drives real fixture transitions: old two main requests plus title total3; new search/describe/call chain five main requests plus title total6, with search/fetch each1. It also tests actual local SDK→HTTP fixture handling, pre-completion/repeated/wrong title, and main-none refusal. Host normalizer exposes only fixed title count/signature/disposition and bounded fields, validates title count against journal entries and retains existing common/specific guards. No raw prompt, unknown value/key, credentials or arbitrary exception enters receipts.

## Identity, resource and evidence boundaries

Guest bounded regular-file preflight adds pinned title, auxiliary, turn context/finalizer, oneshot, reasoning and custom-profile files. Existing driver verifies their exact expected hashes before CLI, alongside OpenAI2.24/httpx and serializer identity. Driver execution delta is only the fixed package root; watchdog execution delta is only fixed roots. One create, paired old/new controls, TTL120/work100/host180/external175, two serial CLI≤30s, six fake decisions/control, relay cutoff and cleanup reserve are unchanged. Owned group TERM/KILL, SDK kill/DELETE/GET404 and UNKNOWN cleanup handling remain. Root independently reads owned SID404 even after normal watchdog exit; exit0 is not qualification.

Preserve all four failed receipts unchanged. This package keeps the original paired-control contract; it does not reuse RED to skip a control. Any new source mismatch, unknown request, excess auxiliary call or timeout remains a stop. Direct hermes chat still omits product run-agent.py and remains partial F2. Retained paid QA20/5/6 and spend3/3 are unaffected by this review. Product source and operational package were not edited; only this report was written.
