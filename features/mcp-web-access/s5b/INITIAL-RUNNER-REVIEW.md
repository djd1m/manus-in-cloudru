# S5b initial runner / UI / packaging source review

Review in progress; no acceptance verdict yet. Candidate `f2ef8aacb91d61b1875b455d1ae58c498c752e62`, parent `17c40d5617e13ebcd56080a6d3a67f43614e20c5`, inspected at `/tmp/cloudru-manus-s5b-review`.

Independent source review. No candidate mutations, cloud/provider/FM/E2B operations or local test execution by this reviewer. Root owns gate execution. Native N1–N3 and operational packaging qualification remain pending and cannot be inferred from local fixtures.

Scope: native config injection/final guards, manager authority/lifecycle, IDs/UI rendering, source/PATH preservation, source-only Hermes packaging and required finite local tests. Accepted provider DNS / SDK traffic-vs-RSS limitations are not reopened.

## Verdict

**NO-GO for source acceptance.** One P1 authority defect and required local qualification gaps remain. No P0 found in this scope. N1–N3 native qualification is separately pending, not itself a code defect. Review uses code-critic/code-impl and direct Ramsay/Bach test honesty; `dz recall` consulted. Architecture vision/degradations files are absent.

## God-object growth

No new manager methods; changes are in existing execution body with focused new serialization module. No new finding.

## Security violations

**R1 — P1 — Codex permits additional arbitrary MCP servers at the effective guard.** `packages/sandbox/src/codex-profile-guard.ts:48` compares only `doc.mcp_servers.manus_web`; it never requires the enclosing server keys to equal `['manus_web']`. A valid injected profile with appended `[mcp_servers.other]` and an arbitrary remote URL or command passes the final validator. This violates FR-3/A2 exactly where the guard promises to reject changed managed configuration before FM delivery. Existing tests mutate the owned entry only. Require exact whole-map authority. Causal regression: valid owned entry succeeds; append sibling server at post-injection write seam → guard rejects, zero FM-bearing runner dispatch and host calls, revoke/kill observed.

## Architectural / anti-pattern concerns

**R2 — P2 — Serializer accepts a narrower grammar than its authority guards.** `packages/sandbox/src/managed-web-profile.ts:26` injects Codex `web_search` using a literal text replacement; valid TOML `model_provider='cloudru_fm'` passes existing guard but receives no top-level disable key and fails after injection. `:28` uses `JSON.parse` although OpenCode's authoritative guard deliberately supports JSONC comments/trailing commas. Valid ordinary recipe-managed configurations therefore become failing web-bound tasks. Use existing semantic parsers/serializers. Causal tests: equivalent accepted TOML quoting/spacing and accepted JSONC comment/trailing-comma controls must produce the same valid managed authority and preserve unrelated allowed content.

## Type / contract issues

**R3 — P2 — New Codex results lose clickable returned source URLs.** `packages/sandbox/src/codex-event-parser.ts:45` preserves the MCP result envelope as output text. `apps/web/src/components/task-event-item.tsx:75` stops recursion beyond depth3. The exact new parser fixture `{content:[{text: JSON.stringify({results:[{url:'https://example.org/'}]})}]}` reaches parsed text at depth3 and `results` at depth4, so its source URL is never rendered as a link. The parser supplies no separate `sources` array. This breaks FR-2/FR-8 actual source rendering; current parser and renderer tests are disconnected. Add a parser→actual renderer causal test with the new fixture, assert a real href, then preserve bounded source extraction across the envelope seam (also cover long/truncated output).

## Edge-case sweep / test quality

**R4 — P1 — Required native manager guard/lifecycle/source/secret tests are not delivered.** `packages/sandbox/src/__tests__/sandbox-manager.test.ts:1` is unchanged; the new `hermes-manager.test.ts:81` exercises one resources mutation only. `managed-web-profile.test.ts:45` runs serializer/guards against mocked command results, not manager dispatch; its provider-secret assertion checks a sentinel never supplied to the fixture. No new web-bound Codex/OpenCode manager success/denial, per-runtime cancellation/deadline/relay-loss/late-handle, or source/PATH preservation matrix exists. FR-3/4/6/8 and A1/A2/A5 require these local oracles independently of native qualification. Causal completion: for each runtime test valid launch and supported-layer/endpoint/allowlist/native-web mutation before FM; explicit validation-purpose refusal; cancel/deadline/lost relay/late handle revoke+kill+no late success; assert actual original source/init/PATH bytes and distinct supplied FM/provider sentinels across guest/config/env/events/artifacts. Existing generic relay tests are useful but do not exercise new runtime wiring.

**R5 — P1 — Required API-backed native browser matrix is absent.** `e2e/mcp-web.spec.ts:7` remains a single Claude scenario; this diff only changes the Codex availability expectation and neutral wording. It never selects, checks readiness for, or launches Codex/OpenCode/Hermes. The component cases at `task-create-dialog-personal.test.tsx:17` inject ready responses and only assert positive default copy. TASK-4/AM-7 explicitly require six added-runtime explicit/default positives, three offline cases, readiness missing/stale, Hermes prerequisite, admission race/stale captured authority, draft/source selection and keyboard behavior. Add the finite deterministic API-backed cases; local fixtures remain distinct from N1–N3 native evidence.

**R6 — P2 — Packaging success/byte preservation tests do not execute the helper's successful path.** `scripts/runtime-images/hermes-mcp-packaging.test.mjs:12` tests missing inputs; `:25` checks Dockerfile source substrings and unrelated repository hashes. Neither calls `prepareHermesBuildContext`, nor obtains a successful `qualifiedHermesInputs` result. Thus omitted/wrong copied patches, generated arguments, or context content can pass. TASK-5 specifically requires effective generated inputs and copied identities, and code-impl P21 excludes substring-only behavior claims. Provide actual qualified local inputs or an explicit testable verification seam; assert generated file bytes/build args and mismatched lock/project/patch rejection, without building or networking.

## Process / done-ness gaps

Required local test coverage is incomplete regardless of eventual aggregate green counts. Root owns execution and exact counts; this review ran no tests. Named checks that exist include per-runtime direct profile validation, Hermes one manager mutation, neutral UI default copy, native-error component styling, and maintained-server repeated native-ID callback UUID separation. The last test uses actual maintained-server HTTP and distinct callback UUIDs; its DB allowance2/allowance1 connection belongs to API/DB review.

## Production safety / packaging

The additive Dockerfile uses an immutable parent input, locked `uv sync`, disables Python downloads and verifies parent lock/project plus copied launcher/configurator/rg hashes. The helper itself invokes no Docker/E2B/network operation and reads no E2B/provider key; no credential ARG/ENV/COPY appears in this recipe. Actual build/import/patch/runtime-marker qualification remains TASK-7 pending. Do not treat source recipe tests as installation evidence.

## Suggestions only

None added.

## Open questions for parent

Resolved: lock `2bc4db…` and project `cadde2…` are backed by fresh root `docs/evidence/s5b-hermes-lock16-prerequisite.json` and supplied during coding (Autopilot sequence189); `VM-PACKAGING-PREFLIGHT.md` records parent/patch observations. They are not invented constants. Dockerfile still correctly verifies actual parent bytes at build time; no build success is claimed. Existing corporate BuildKit secret/proxy/CA mechanics need a concrete root operational invocation before TASK-7: recipe currently contains no secret mounts. Helper requires `/workspace/` while actual existing VM build location differs; resolve this path with the operator recipe before execution. These operational integration facts do not justify extra infrastructure or credential ARG/ENV layers.

## Skipped checks

No cloud/VM/registry/provider/FM/E2B/native operation, test execution, candidate edit or commit. API admission/reservation finite V/A matrices are owned by the parallel API/DB reviewer; no verdict on their completeness here. Accepted SDK consumed-traffic versus RSS and provider DNS limitations are not reopened. Native Codex/OpenCode/Hermes interoperability and N1–N3 IDs/error/download/direct404 remain unproven until root operations.
