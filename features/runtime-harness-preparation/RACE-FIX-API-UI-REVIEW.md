# S3 race-fix API/UI review

Verified published commit `ef389d4d061c1c508ec6d6e4e9ebe512341bfd1c` in the review checkout. **Scoped API/UI race-fix PASS.** No new actionable regression found. Runner Astra separately assesses the complete RUN13 dispatch guard; this report checks its validation-service integration.

FM settings GET completion now checks a monotonically increasing load generation; effect cleanup and save/delete invalidate older loads, including their error/loading-finally writes. Loads never erase the API-key draft and update the model only if no intervening model edit occurred. Mutations are serialized by savingRef, disable editable inputs, and clear the submitted key only after success with matching edit version. This fixes the concrete duplicate-GET→cleared-key→PUT400 path without weakening the save contract or changing owner credentials/model semantics.

The new settings-load-race browser test controls two GET responses, returns the newer response first, edits both fields, releases the older response, verifies both fields and the exact PUT payload. It asserts a configured result and releases its delayed response in finally. It targets the observed dev StrictMode double-effect schedule without an arbitrary sleep; mocked settings responses are appropriate for this focused race test and do not substitute for the separate real-API preparation browser flow.

Validation adds its local cancellation signal only after owned record lookup and only for a running job, retains durable cancel/status CAS, and removes the local signal when the run finishes. Both syntax and preparation receive an awaited durable cancellation check plus a synchronous last-moment cancellation callback at the actual SDK command invocation. Ownership, known-ID persistence-before-active ordering, fixed deadline and normal cleanup remain intact. No provider key is added to the preparation path by these callbacks.

No tests, app edits, service starts or credential reads by reviewer. Generated `.next-live-s3` output was excluded. Root final suites, RUN13 independent runner verdict and fresh live attempt evidence on this published head remain S3 acceptance gates.
