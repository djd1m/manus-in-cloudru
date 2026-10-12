# S4a returned-code API/DB review

Verified clean detached source `afd6dad333302e65c16a4d0c1677c1a8ac8e59a5` in `/tmp/cloudru-manus-s4a-review`. Reviewed returned API/domain changes, prior A1–A4 closure, identity/default/launch paths, internal-purpose boundaries and added tests. **Scoped API/DB code-review PASS.** No remaining actionable blocker found in this scope. Runner/parser, UI, final tests and root live acceptance remain separate gates.

| Finding | Closure |
|---|---|
| A1 revoked PASS resurrected by GET | Closed. Settlement preserves succeeded and explicit non-cleanup failed outcomes, including precise credential invalidation. Only pending/cleanup-failed operation outcome may settle. checkedAt is written once and retained. Tests invalidate→settle/poll→readiness refusal, stable checkedAt and a genuinely new successful attempt. |
| A2 missing configuration identity | Closed. runtimeIdentityMatches validates the stored probe v4 snapshot against current template/registry, selected model/context/metadata version, adapter/parser versions, observed asset/helper and exact authority. The same function is used by status DTO and authoritative readiness; default and task launch call that readiness function with current config. |
| A3 same supplied key generation preserved | Closed. Every supplied key rotates a random generation; no decrypted-key comparison. Same-model/no-key update retains generation. Tests cover replacement/model/delete-recreate. Encryption/AAD path remains canonical. |
| A4 superseded operations permanently pending | Closed. Settlement records owned historical internal Task outcome independently from current latest/enable/generation readiness, without altering the latest pointer. Tests finish superseded/disabled checks while refusing current readiness. |

A5's raw internal-artifact/event prohibition remains withdrawn. Reusing hidden internal Task persistence is allowed; lack of separate safe digest DTO remains the previously noted nonblocking alignment detail, not a new storage-policy requirement.

## Cross-path checks

Launch still captures current FM row/decrypted credential and immutable check authority within the owner transaction, then returns the captured value without another credential read. Sandbox/provider work starts after transaction release. Default-only changes now use explicit preference CAS, update the per-runtime projection atomically and leave settingsVersion/latestCheck unchanged; a real-DB competing-default test asserts one winner and retained PASS.

Personal check and preparation admission share the owned resource query, including terminal unresolved cleanup. Check creation is a private server operation; public task payload cannot select the internal purpose. Normal list/detail/artifact/delete/interrupt/message/cleanup and both WebSocket lookup phases retain purpose filtering plus ownership. Historical settlement verifies check/task owner and internal purpose. Old same-generation callbacks still cannot revoke a newer exact attempt.

The identity regression now supplies valid probe snapshots and rejects modified asset revision/CLI/helper, adapter/parser, model metadata/context, registry and authority. It no longer seeds an identity-free successful row as sufficient readiness. State/default tests use real PostgreSQL; actual app registration/negative route coverage remains. No auth bypass, background paid validation, TTL or new lifecycle runner was introduced by these fixes.

Reviewer performed no tests, builds, provider calls or source edits. Root's npm install/test/build results and final real Claude personal-check→selected source/task→artifact/cancel/cleanup receipt establish execution acceptance; this source PASS does not imply other runtime/S5 readiness.
