# Independent final MR14 Hermes source review

2026-10-18, GPT-6 Astra. **SCOPED SOURCE GO for exact MR14 commit `7a5687be412f64070dbfe68889ed82a5e9dd7915` to enter root's isolated integration/local-gate workflow. HERMES-T1/T2 are corrected by source inspection. No executed-test, full-CLI/F2, paid/native Hermes N2 or release GO is claimed.** No apply/merge/product edits, tests or live operations performed by reviewer; only this report written.

Corporate task122267fe-9206-4975-8182-82f8c1932f56, GPT-6 Sol; root reports successful retry delivery, MR14. Independently resolved actual Git object/parent:7a5687→1f4b317f8ca80963db8597892030cc6217d0b289. Read exact12-file diff, final fixtures/test helper and seed consumer code; do not treat earlier exported snapshotdc5bc… as final source. Final digest spelling is `mcp-http-loopback-v2:hermes:search:fetch_content:strict:deny-native:cli-configured-server-key`, differing from the earlier uncommitted snapshot; all subsequent source/config bindings must use this delivered implementation.

## Product scope and security

Only two production files change: hermes-runtime-adapter.ts uses configured key manus_web for web-enabled CLI; mcp-relay.ts versions only Hermes web digest. Offline argv, image/operator asset identity, parser, provider/ledger/API/schema, launcher/configurator and audit assets remain unchanged. No all/* selector, arbitrary MCP, native web/search enablement, provider key exposure, extra privileges or new service.

The registered toolset/native tool-name contracts remain untouched; the bare key is only CLI discovery selection. Existing exact managed-profile guard still rejects foreign/widened entries. Codex digest retains its approved per-tool-approvev2 exact value, Claude/OpenCode remainv1. Tests explicitly assert those invariants. Removing Hermes from the old Codex test's all-other-v1 loop is correct and compensated by explicit Hermes-not-old assertion, not an unrelated weakening.

Personal runtime identity semantics are unchanged; this web-only selector/digest correction does not by itself require a new offline personal check or fabricated asset revision. Old captured Hermes web authority must refuse; new admission naturally captures current digest. No historical snapshot/readiness row is rewritten or seeded.

## Original findings

**HERMES-T1 — CLOSED at source level.** Final `hermes-manager.test.ts` now creates a shared qualified owned web-positive setup, including webMcpClientQualification, current bundle/digest and valid material/purpose. Stale case changes only web.configDigest to exactv1. Factory.create is a real vi spy and asserted zero; host.call zero. Matching-v2 counterpart independently reaches exactly one factory create, native runner command and task_complete. Removing the manager current-digest comparator would let the stale case launch and fail these assertions. The previous missing-qualification confound is gone.

**HERMES-T2 — CLOSED at source level.** F1 is implemented inside the existing manager positive test rather than a separately named hermes-cli-mcp-filter.test.ts. It reads actual manager-generated argv and managed config, adds one foreign configured server as a negative discrimination control, then invokes pinned Python checker. The checker extracts and executes unchanged AST nodes for `set_mcp_server_filter` and `discover_mcp_tools`; original name-selection logic is not duplicated. Only unrelated SDK/lock/registration dependencies are stubbed to observe selected server keys. Old prefixed argv produces selected[], current bare argv produces exactly['manus_web'] despite configured foreign sibling. Restoring old product argv fails the current-positive assertion.

Fixtures independently match pinned commit818c13be1dc4fd28987e1e881a9408224afd4535:

| Fixture | Bytes | Git blob | SHA256 |
| --- | --- | --- | --- |
| mcp_startup.py | 14329 | b1cbbb39f09b3f668192de17473efd18117db78a | c44f0fa67e3159adc6484df673f0a8de22cc4e6f787e3126d97a0b849379ed65 |
| mcp_tool_discovery.py | 44720 | 84c6c0c6729fe69ec9c488c793226f5cc1730c7f | 01d977547d3871bd1e9dd2b2ae5af4fa3212e6e126c8eb68ed770329ee39e83d |

Checker verifies Git blobs before execution. PROVENANCE.md records source paths/commit and MIT license is included. Full upstream fixture size is provenance-preserving test data, not new production orchestration. New fixture paths must be included in measured QE/source manifests; do not keep the old expected new-test filename as a false claim that it exists.

## F1–F5 and evidence limits

| Gate | Result |
| --- | --- |
| F1 | Delivered causal actual-pinned filter/discovery function test; root must execute it on final source. It proves selection logic, not native network registration/full CLI. |
| F2 | **UNVERIFIED in this Git delivery.** No full CLI/fake-model/maintained-MCP protocol/stdout evidence is present in these changes. Existing separately reviewed keyless full-CLI qualification must bind returned actual argv/config/digest/image before paid N2. A mocked register_mcp_servers callback in F1 is intentionally not F2 proof. |
| F3 | Existing security, source/PATH, personal-validation/offline and manager matrix retained; manager positive now asserts correct selector and runtime-adapter offline test excludes manus_web. No production guard relaxed. |
| F4 | Real-DB old-v1 stored+host test parameterized to Hermes with qualified webSnapshot, otherwise matching owner/bundle/generation/account/deadline/sparequota, zero new transport/receipt/spend and historical equality; new-v2 one-dispatch positive. Existing real authorizeRuntimeLaunch explicit/default Hermes matrix asserts current helper digest. Corrected manager seam adds before-factory refusal. All require actual final PostgreSQL execution. |
| F5 | Parser implementation unchanged. New malformed native stdout test requires AGENT_EVENT_INVALID and failed state after later successful result; no blanket ignore/reset. Corrected CLI's clean stdout remains F2-unverified; historical offending bytes still unidentified. |

No remaining material source-quality finding in the inspected narrow fix. Root must run exact candidate typecheck/API/sandbox/MCP/web/realDB/browser gates; no previousab53 counts or coder-reported results are borrowed here. Python3 fixture runtime and exact blobs must be available; failure/skip is not a pass. Preserve previous concurrent timing failures as historical when reporting subsequent runs.

## Platform delivery versus product qualification

The earlier push_forbidden/noMR occurrence remains a real platform delivery failure with recoverable diff. Root's subsequent successful retry/MR14 recovers delivery; it does not erase the original occurrence or prove any token/branch/service-identity cause. Conversely platform recovery is not a code-test or native acceptance result. Final source includes additional corrections/fixtures beyond the earlier eight-file snapshot, which is why this review binds7a5687 exactly.

## Next gates

Proceed with isolated exact-source integration and canonical local tests, then retained-lineage QE rebind including corrected findings and fixture scope. Complete independently reviewed full-CLI keyless red/green with actual returned generated selector/profile and structured stdout before another paid Hermes task. Keep accepted3N1 and Codex/OpenCodeN2 and all failed Hermes/history/spend unchanged; one-task continuation requires its separately frozen/reviewed operational package and current baseline. No merge, provider call or live admission was performed or approved by this report.
