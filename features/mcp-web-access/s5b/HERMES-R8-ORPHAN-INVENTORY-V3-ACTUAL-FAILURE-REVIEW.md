# Independent actual inventory v3 failure audit

2026-10-18. **Failed/inconclusive inventory; NO-GO for accepting absence, retrying v3 or admitting a task from this result.** Reviewer made no E2B/HTTP request and no mutation. Local source/receipt-path/process inspection and one fresh READ ONLY QA/main comparison only. dz recall consulted.

Exact source99f9106379ac5a809cd7037c5d3af29c413ef34153b15c3c5bcd661c22d34698, installed execution bindingc561d1cc9fc51b2dc7fe6cf43e2545a94c0e7b77a65b146de2e199f996c3a562 and source manifest3e5d997e17cada512fefa34666268fb2f58279e75b5ef74e17f0457a7b253a0a independently match. lstat confirms no v3 receipt.json. Root reports one invocation exited1 in about23ms with sanitized errorClass RESPONSE_SCOPE; reviewer did not execute or repeat that invocation.

Fresh API62689/UI62710 start-time/group identities and sole4234/3234listeners remain unchanged. Fresh reviewed READ ONLY QA/main projection again equals full21c64d9b0b5d86b95613d466bf9c07dfaecf16a4e208891c4525739ee2a4d9964c:21tasks/5checks/6web receipts/spend3/3, main0spend/receipts, no active/open work, r6 failed task preserved. No new task or provider ledger charge is observed. This does not measure external billing or historical E2B create-request counts.

## Confirmed local incompatibility; actual response unknown

Pinned E2B SDK2.46.1 dist/index.js lines1034–1037 configures query arrays with style=form, explode=false. Its sandbox paginator passes state as an array to GET /v2/sandboxes at lines5130–5138; therefore states are serialized as one comma-separated parameter. V3 instead appends repeated state=running&state=paused parameters. This is a concrete request-encoding mismatch to the claimed SDK-equivalent query. Prior source reviews checked the endpoint and x-next-token behavior but missed this serialization detail; their compatibility claim must be narrowed accordingly.

SDK types also describe state as a SandboxState array; response mapping expects raw sandboxID/state/startedAt and cursor from x-next-token. V3's mocked tests generated responses without checking complete query encoding, so their PASS could not establish server query compatibility.

The mismatch is a plausible cause, not proof of HTTP400. RESPONSE_SCOPE is used for non200/missing response, redirect, wrong final URL and out-of-scope/malformed row fields. No bounded accepted status/response diagnostic was retained. Runtime23ms and absent receipt cannot distinguish those branches or show zero visible sandboxes. No raw API logs were read/exported/hashed, and no new remote query was made to manufacture retrospective certainty.

## Next version prerequisites

Preserve this failed one-shot outcome and installed binding; do not rerun v3 or synthesize a zero-count receipt. A separately versioned GO-false v4 should match the pinned SDK's complete query serialization and test its actual encoded query against a local SDK/OpenAPI serializer or intercepted exact SDK request, with no live transport. Add bounded allowlisted failure diagnostics sufficient to distinguish status/redirect/URL-scope/body/row rejection without storing URL credentials, SIDs, tokens, raw response or sensitive logs.

Retain exact origin/credential-file/output identity, O_NOFOLLOW, early output refusal, page/body/deadline limits, manual redirects, post-await checks and sanitized output. Source and exact new execution binding need independent review before a separately authorized observation. No retry is inherited from v3's receipt absence, and no task admission follows from a fixed test.

Any future zero result remains only current credential/control/window/state visibility. authenticatedE2BAccountIdentity remains UNVERIFIED unless separately established; historicalCreateHttpCount remains UNKNOWN. Actual inventory acceptance, credential/control provenance, fresh startup/readiness/ledger and exact R8 admission decision remain separate gates.
