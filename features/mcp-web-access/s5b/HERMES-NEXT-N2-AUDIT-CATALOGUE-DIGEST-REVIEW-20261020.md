# Independent historical audit catalogue digest review

2026-10-20. **Scoped GO to use the verified digest as the expected exact handshake result for the unchanged pinned Hermes/server configuration, subject to protocol-version caveat below. No live N2 acceptance/admission GO.** Reviewer performed bounded RepeatableRead SET TRANSACTION READ ONLY reads with same-transaction current_database/current_schema checks against retained QA, plus local source/bundle comparisons after dz recall. No writes/control/provider/browser operation. Artifact contents were not printed or copied to a file.

Actual completed/cleanup-confirmed R8C user task9975d964-4777-4856-b5ca-ff8844cc2869 has the expected stored audit: **989bytes**, artifact SHA **e9bcfe84361ce3b2e1fde35e58a108b79eb38699e013623d6e8eedf32afbe03a**, version1/scope first-completed-handshake/state complete, exactly initialize and tools/list records with status200. Protocol **2025-11-25**, server manus-managed-web, tools search/fetch_content. Independently computed:

`SHA256(Buffer.from(JSON.stringify(records.map(record => record.result))))`

equals **b60d1552e36d0c470e54765be23817899672fd5ad42ceb3e9d2c03cef1dd387f**, exactly root's observation. This is the MR19 auditResultsSha256 serialization, not the complete artifact digest or a sorted-key canonical serializer.

## Source identity and what can vary

Current qualified candidate's bundled `packages/sandbox/dist/assets/web-mcp-server.cjs` SHA **91526c57c04a2c714e7298d874657874b96185f4339c7fda075115437f0969cc** equals the R8C binding. Current audit source SHA **c949717e7c90eae883f52e4bc7a1ce4907f55ba06c576ddd74bf7bc096411889** also equals its R8C pin. Server source, audit source and bundled server bytes independently compare equal between old R8C checkout and current413552ee candidate. This verifies source/bundle continuity, not execution of those bytes in a new sandbox.

The retained result objects contain public protocol/server capabilities and fixed two-tool definitions. The digest deliberately excludes JSON-RPC request IDs and record wrapper metadata. Current server defines static name/version/tools/descriptions/schemas; audit stores only initialize result keys protocolVersion/capabilities/serverInfo and tools/list result. No per-task SID, nonce, token, prompt, provider response or timestamp is part of these current result definitions. Registration/order/schema serialization are byte-sensitive; preserving the exact bundle matters.

**Protocol version is legitimately request-dependent.** Installed MCP server `_oninitialize` returns a requested supported version, otherwise latest. Supported versions are2025-11-25,2025-06-18,2025-03-26,2024-11-05,2024-10-07. Therefore an otherwise valid client requesting2025-06-18 may produce a different initialize result/digest under identical server bytes. The audit file does not retain initialize request.params, so2025-11-25 response alone cannot prove which version the client requested. The same pinned Hermes client/server setup and historical observation justify an expected exact digest, but not a universal assertion that every legitimate handshake must have it.

For the next bounded attempt either retain this one exact expected digest as a deliberately strict version-specific gate, accepting that a legitimate different negotiation yields NO-GO/no retry, or pre-review an explicit semantic protocol/version policy and deterministic catalogue comparison before admission. Never replace expected digest with a newly observed value after the paid run. A match still must be captured from the new same-task live original audit with copy/download equality; the historical artifact cannot substitute for that evidence or the missing wrapper witness.

## Newly confirmed MR19 stored-path blocker

The first independent READ ONLY query assumed stored path `/artifacts/mcp-protocol-audit.json` and refused at metadata cardinality before reading content. A second bounded metadata-qualified READ ONLY read found the unique **bare basename** stored path `mcp-protocol-audit.json`, then verified989bytes/digest. Both transactions were read-only; no data was changed.

This is the product storage contract: artifact-collector.ts strips `/artifacts/` from guest paths, and task-repository persists artifact.path. MR19 operator reportOriginal currently queries `/artifacts/`+reportName, so the future report.md lookup would miss the legitimate stored artifact after provider spend. **Executable admission NO-GO until this adapter uses the exact stored relative path `report.md` while guest write/copy paths remain `/artifacts/report.md` and `/artifacts/mcp-protocol-audit.json`.** Add a realistic metadata/content fixture for this boundary; do not use loose suffix matching or permit traversal. This concrete defect was hidden by synthetic IO fixtures and is independent of the now-verified catalogue digest.
