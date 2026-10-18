# Independent review: pre-startup full20 comparator initial package

2026-10-18, Astra. **SOURCE NO-GO for the actual retained inputs until main default-public compatibility is repaired.** No actual DB/network/startup/admission approval. No live operations by reviewer.

Verified hashes: package105b077eac2d1b5a24989652d7c3e85a1250af8c0ba2ef2b42e38df3fd4dd849; binding7af705df6d5f51788340327d7eca990c020080ebbda2bfc57a228fb1e2b6ea7b; comparea147032bb5ef9f810fbd2027a63e9636679fb0ab541fec5b8fe22cdd56d3e08d; core5b22072ac5da1ec8184b37e143d9b1451491a7b385a17290c31e342e5d40f739; offline receiptcbcdb6ee3d1381c9e2288d87860f57dddbc531f794f7df99c13cd3f814bc684e. Independently ran offline-check: exit0/PASS. An additional extracted-function test reproduces the incompatibility below. dz recall consulted.

## P1 COMP-1 — comparator rejects actual implicit-public main database configuration

Root's safe read-only config observation establishes main URL pathname /manusru with no schema query parameter (default public). compare.cjs dbUrl requires get('schema')===schema for both QA and main, while initial binding validation requires expectedMainSchema truthy. Setting expectedMainSchema='public' therefore rejects the actual main configuration before SELECT; null cannot bypass it. The exact helper rejects a synthetic same-shaped URL in the independent offline reproduction.

Repair only the main target validator: require expected main database manusru and effective main schema `(schemaParam ?? 'public') === 'public'`; retain explicit exact QA schema s5a_liveqa_20261015. Reject empty or foreign schema and wrong database/protocol. Bind/review the forthcoming archival r3 package as the dependency rather than treating archival r2's same issue as repaired by flags. Test implicit/explicit public, empty/foreign main and absent/wrong QA without reading private config in tests. New frozen hashes required; no private URL rewrite or schema mutation.

## Otherwise sound source boundaries

Future baseline manifest/projection/source package and independent actual archive-review hashes are externally bound inputs, currently null. Comparator verifies private archive directory/file properties, exact bytes and manifest's projection digest before reading current state. It does not generate an expected baseline from the new read. Preserve manifest independentReviewStatus=pending as immutable historical output; the separate hash-bound actual-result review must supply approval. A collector source review alone is insufficient for archiveReviewPath.

Core requires the declared current-full20 schema,20/5/6/spend3/3/caps4/4, historical16/last4 scope flags and fresh two-read stability, then exact current canonical bytes/hash equality. This equality detects new/changed IDs/events/artifacts/settings/account metadata without needing raw content. A baseline may not be replaced or rebased because comparison fails.

Referenced archival r2 modules are hash-checked before import and preserve safe scalar/select-only QA/main RepeatableRead READ ONLY reads, query caps and payload exclusions. readonly-io carries the reviewed manual redirect, exact response URL and post-response deadline fixes. QA ports off, main healthy and all bound historical SID404 are re-observed; no create/cancel/startup or DB writes exist in the comparator path. Actual API readiness remains pending after startup, explicitly not inferred from metadata equality.

No additional blocking issue found in this initial scope. Null archive/source/result-review/control/asset/main-target bindings and false GO/sourceReview gates remain necessary. Actual archive and its independent review must exist before use. Same main-validator repair is also needed in the pending archival r3; this note does not approve unseen r3 bytes.

Only this note written. Product/package/accepted docs unchanged; no actual DB/GET/E2B/service/provider calls.
