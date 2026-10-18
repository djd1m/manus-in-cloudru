# Pinned-source addendum: startup probes and custom reasoning

2026-10-18, independent Astra, read-only. This supplements HERMES-KEYLESS-OBSERVE3-DIAGNOSIS-PLAN.md. **GO for narrow offline fixture correction and tests; resource GO remains pending their results and exact-byte package review.** No product change, test or resource was executed by this reviewer.

The newly available official checkout `/tmp/s5b-hermes-pinned-source-repo` is exactly818c13be1dc4fd28987e1e881a9408224afd4535. The additional source materially explains the observed shape. It does not recover the actual raw paths or POST field from the historical receipt.

## Five GETs have a concrete expected source

`agent/agent_init.py:2154` defines `_configure_ollama_num_ctx`; initialization invokes it at2486. A local base without an explicit num_ctx triggers `query_ollama_num_ctx` independently of discover_models=false. `agent/model_metadata.py:1451` calls `_is_ollama_server`, which invokes `detect_local_server_type` at717.

That function's waterfall at743–747 contains exactly five GET literals: one LM Studio probe, one Ollama probe, two llama.cpp probe variants and one vLLM probe. Each maps to revision3's broad OTHER class and carries no query. For the current fixture's non200 responses, the loop visits all five, returns no recognized server and never needs the Ollama-specific POST. This is a source-derived expected sequence matching all five observed journal entries. Other call sites may share the cached detector; the receipt cannot identify which first invoked it or prove the historical five literals individually.

This is legitimate local-server capability detection, not a demonstrated managed-web escape. Returning a bounded404 for these five exact source literals is faithful negative capability behavior. Treating each expected negative probe as a fatal model-fixture violation is unnecessarily incompatible with this pinned startup path.

## A concrete unsupported POST field exists

`plugins/model-providers/custom/__init__.py:46–54` supplies the default enabled/medium reasoning configuration. Its `build_api_kwargs_extras` at56–88 emits top-level reasoning_effort. `agent/reasoning_params.py:46–83` obtains this default for chat-completions when no explicit effort is set, unless known capabilities disable it. The staged synthetic config leaves effort unset; it uses a custom provider and an unknown synthetic model. `agent/transports/chat_completions.py:564–570` merges profile top-level fields into the API kwargs. The fixture omits reasoning_effort from its allowlist.

Therefore reasoning_effort is a source-qualified expected extra field for this profile path. The observed UnexpectedRequestField is consistent with it, but the historical receipt did not preserve an enum identifying the key, and runtime profile/capability resolution could affect emission. Do not assert the historical field/value was definitely reasoning_effort/medium. The checkout uv.lock pins OpenAI2.24.0; that lock alone does not establish the installed guest package version or actual wire serialization. SDK options such as timeout must still not be admitted as body fields merely because they occur in kwargs.

## Narrow correction and causal tests

- Match only the five exact source literals for GET, require no query, and assign separate fixed probe enums. Return bounded404 without poisoning the fixture's model-decision failure latch. Record a fixed `negative_capability_probe` disposition. Keep wrong method, unknown path, query, encoding and trailing-slash variants fatal; do not recognize arbitrary prefix matches. Do not return a fake successful server identity.
- Permit optional reasoning_effort only with the narrow value justified by the same-config offline replay (expected medium); wrong types/values and all other unknown fields remain rejected. Record fixed field-presence/shape enums only, never raw unknown keys or values. Do not broadly ignore provider extras.
- Replay the actual pinned detector against the local dummy HTTP fixture and assert the five ordered negative probes, returned None, no additional metadata POST, finite count and no fatal latch. This must exercise the original function, not a handwritten five-GET list alone.
- Exercise the actual pinned custom profile/default reasoning path and matching SDK serializer with the synthetic config against a local mock transport. Assert the top-level structural field and its validated value, and demonstrate old fixture rejection versus corrected fixture acceptance. Bind source blobs and SDK version; do not substitute kwargs construction for serialization evidence.
- Retain red tests for unknown route/key/type/value, all near misses, first/later true failures, bounded journals, sentinel non-disclosure and unknowns failing closed. Adapt positive model-control guards to distinguish observed expected404 probes from true violations. Keep old zero-managed-callback and new exact search/fetch/audit/structured-terminal predicates unchanged.

After these tests actually pass and a frozen package is reviewed, exactly one fourth keyless sandbox can be justified to verify installed-CLI behavior. Preserve three prior failures; retain source7a5687/asset bindings, TTL120s, external watchdog175s, work100s, two serial≤30s controls and owned cleanup/independent404. No automatic fifth attempt or paid task. Direct CLI remains partial F2 until wrapper equivalence is separately established.

Pinned Git blob identities: model_metadata.py00c61931407e3d79c49f1c2c57085d3bd20a5a1f; reasoning_params.py3749faa67e45bccabd12b418e35b04345099d305; custom profile2858553dc8c7d3004d87de813504894ee94ac932; uv.lock2b9135989931cc4ef8a696c9f7371671fe03190e. Read-only git show may lazily retrieve missing blobs from the official filtered repository; no live runtime or provider was contacted. `dz recall` consulted.
