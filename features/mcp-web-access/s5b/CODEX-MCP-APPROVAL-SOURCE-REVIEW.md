# Codex MCP approval patch — independent source review

Candidate `4da1307639b56efb1f388687a133f49d6c3fc5f0`, base `44980af0626efaf8d2f39c2f83379545bbbda332`, reviewed detached checkout `/tmp/cloudru-manus-s5b-approval-review`. Corporate Autopilot task49305679/MR13; independent Astra reviewer, not coder. Six changed sandbox files,57insertions/10deletions. AGENTS, fix plan, contract review, sanitized failure evidence and memory recall applied.

**NO-GO for claiming TASK10–12 source qualification complete yet: one required local authority regression gap remains. The implementation itself is narrowly correct by source inspection; no P0/P1 or privilege-widening defect found.** Native approval-path acceptance remains a separate unsatisfied gate and must not be inferred from the config tests. This review does not request a global policy change, image upgrade or paid probe.

## Implementation checked

`managed-web-profile.ts:29` adds only `tools.search.approval_mode=approve` and `tools.fetch_content.approval_mode=approve` under the single owned manus_web server. Existing semantic TOML serialization, loopback URL, required/enabled, exact two-tool allowlist, timeouts and native web denial remain. No server-wide approval default, wildcard or new tool authorization is introduced.

`codex-profile-guard.ts:49` extends the existing exact whole-entry check with precisely that nested two-tool shape. Existing enclosing server own-key/cardinality check remains, so foreign sibling servers do not become legal. Extra/missing/changed approval keys, server defaults, third/wildcard tools and project layers reject. This is an extension of the existing canonical guard, not a new approval mechanism.

Global `approval_policy=never`, workspace sandbox, shell flags, original source/PATH and offline argv are unchanged in codex-runtime-adapter.ts. Runtime-validation/offline paths still do not invoke web-profile injection. No new credential/env/API/DB schema or capability registry. Existing host account/ownership/budget/URL controls remain authoritative; the patch does not make generic shell or external MCP approval permissive.

`mcp-relay.ts:12` changes only Codex config digest to v2/per-tool-approve. Claude/OpenCode/Hermes previous digest bytes are preserved and explicitly asserted. Source trace confirms admission captures `webMcpConfigDigest(runtimeId)`, manager rejects stale digest before sandbox creation, and reserveWebRequest compares the binding against current runtime digest before receipt creation or transport. Historical snapshots are not rewritten. The manager stale-v1 test correctly keeps all other authority valid and asserts zero factory/host calls.

## Material test finding

**APPROVAL-T1 — MEDIUM — required real-DB current-policy digest refusal/capture seam is not tested.** New coverage at `packages/sandbox/src/__tests__/codex-runtime-adapter.test.ts:98` exercises only SandboxManager with mocked sandbox/host. No API tests changed. Existing `apps/api/src/__tests__/web-capability-db.test.ts:137` uses the current digest for its positive control and mutates account/bundle; it does not place the old valid Codex v1 digest in BOTH the stored snapshot and the host binding. Thus it cannot prove the host's current-digest check at `apps/api/src/services/web-budget.ts:31` blocks an otherwise internally matching stale authorization without spending. TASK11/12 explicitly require admission→manager→reserve coverage for this semantic authority change.

Required causal completion through corporate Autopilot: add a canonical real-DB test with valid owned executing task/deadline/account and matching old-v1 stored/host digest; expect stale_task, zero new receipt/transport and unchanged spend/history. Add matching v2 positive control reaching one accounted callback, and actual admission capture assertion for the new Codex digest. Preserve other runtime digests. The old-v1 case must fail if the current-digest comparator is removed while stored-vs-input equality remains. No provider call is needed; fake transport with real reservation transaction is sufficient. This is a bounded requested test gap, not an alleged production bypass in the inspected implementation.

## Test quality and observed evidence

New direct guard cases cover missing search override, prompt/auto/writes mutation, default approval, third tool, wildcard and project injection, alongside endpoint/native-web/required/foreign controls; compact single-quote/inline TOML positive remains. Manager post-injection tests mutate foreign/missing/changed/default policy and assert no credentialed runner command, no host call, revoke and sandbox kill; positive counterpart reaches runner. Existing broad source/PATH/offline/validation controls remain. These causally test serialization/guards, not actual Codex tool approval.

The new profile test parses the serialized result and asserts exact per-tool settings; two additional source-string assertions are redundant with behavior but are not a material blocker. JSON.stringify field-order strictness predates this patch and generated canonical order is stable; no unrelated refactor requested.

Autopilot-reported focused58/58 and test:mcp35/35 are reported claims, not independently executed evidence here. This review checkout has no node_modules/.bin/vitest, so no test/build run was attempted and no borrowed compiled workspace result is presented as candidate validation. Root can install/prepare exact dependencies and run canonical gates independently. Pipeline6047034 failure has no available job output in the supplied evidence; it cannot be attributed to source, tests or infrastructure from the failed status alone.

## Pinned native qualification remains open

[Official OpenAI MCP documentation](https://learn.chatgpt.com/docs/extend/mcp?surface=cli), reopened for this review, documents per-tool approval overrides. The existing pinned-schema cache supports the configuration shape. Neither proves that deployed Codex0.162.1 resolves approve under global never as intended or that stricter managed requirements remain restrictive.

No new pinned effective-policy source trace, immutable provenance/executable observation or actual native CLI approval oracle is included in the six-file patch. If the coder supplied separate TASK10 evidence, attach and independently review it; do not invent absence of runtime support from missing evidence. A future genuine result must show callbacks/results instead of the previously observed approval error. Mock manager completion/host-no-call assertions and generic MCP SDK tests cannot certify that. Per the accepted plan, root may own separately bounded native qualification when no supported local keyless invocation exists; it remains an explicit prerequisite, not grounds to widen approval policy.

The genuine failed Codex positive task remains failed acceptance despite task completion/cleanup404/audit capture and zero provider receipts. The new ordinary research task must be valid-only; retain prior invalid-port evidence separately. Root must use reviewed cumulative continuation with +3/+3 allowance/history preserved, no automatic retries/reset. Nothing in this source review authorizes model/provider/E2B operations.

## Scope / next gate

Return only APPROVAL-T1's bounded test repair and TASK10 evidence clarification to Autopilot GPT-6 Sol, preserving this minimal product delta; root runs exact-source canonical gates and independently reviews native compatibility before operational continuation. New source/QE manifest must retain prior condition lineage and distinguish source, local tests and native acceptance. No code edits, services, DB/E2B/VM/model/provider/TinyFish calls or commits performed by reviewer. Only this report written; official docs retrieval was read-only web access.
