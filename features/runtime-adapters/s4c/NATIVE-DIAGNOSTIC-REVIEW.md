# OpenCode native diagnostic delta review

**Scoped GO.** Exact commit `71bca753c9d3ab0be15220441770d7d1d2324c07`, parent `06f8cc57a1c909cc5b5ca8466cacb07572975a73`. Reviewed the complete two-file parser/test delta statically; no concrete blocker found.

The parser now selects a nonempty string from nested error.data.message, legacy error.message, error.name or top-level message, with the existing10000-character bound. Native name is independently limited to256characters; statusCode is emitted only for an integer100–599 and isRetryable only for a boolean. Non-string message objects, responseBody and header objects are not spread/serialized into the normalized event. This matches the observed native nested envelope and fixes the previously lost diagnostic fields without copying the full provider object.

Terminal state is set failed at the same point as before. Public code remains AGENT_ERROR, later stop cannot revive failure, and existing manager still requires native completion plus CLI0. Snapshot, model/profile configuration, credentials, retry behavior and lifecycle are unchanged. The new retryable metadata does not itself initiate a retry or classify HTTP400 as a revoked credential.

Actual manager lineage remains intact: complete frame text is redacted before native parsing, then every emitted data value/key is recursively redacted again after JSON decoding and before persistence/broadcast. Existing manager regressions cover split streams and JSON-escaped credential text; this delta does not bypass that shared path. Parser-only tests therefore establish projection/bounds/omission, while manager redaction is supported by the unchanged consumer and its existing tests. No claim is made that arbitrary diagnostic prose is free of every conceivable secret; the concrete body/header objects are omitted and the captured FM credential continues through the existing redaction policy.

The new tests assert useful nested APIError message/status/retryability, omit sentinel provider body/header content, cover legacy/name/top-level fallback and invalid types/ranges, enforce length bounds and failed terminal state. No old assertion was weakened. Root owns their actual execution and exact-head local gates.

This is diagnostic-source approval, not RCA or OpenCode live acceptance. Original failed personal probe remains failed; further authorized native work should use its actual diagnostic evidence, without assuming that better error projection fixed the underlying failure. No tests, provider calls, keys, VM actions or product edits were performed by this reviewer.
