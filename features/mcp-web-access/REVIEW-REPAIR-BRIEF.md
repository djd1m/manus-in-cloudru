# S5a bounded repair batch on delivered 9c621f95

Implement on `9c621f95ce37f9584bb6d89136450d9070df93ec`, preserving the complete
vertical and already corrected source-link rendering, fetch response fitting,
truncation metadata and mode-specific unmanaged MCP guard. This is one repair
batch under the existing plan/ADRs, not a new architecture. Sol codes; separate
Astra reviewers check the returned delta. Root runs local/live acceptance.

Root local evidence: API282, sandbox198, web26, typecheck/builds, default browser,
S3 preparation, personal-local and Codex gates pass. Actual DB50 plus four new
web DB cases passed on unchanged accounting code. MCP browser fails at its
foreign-user check: expected403, actual401; cancellation is not reached. These
passes do not close the defects below. No live provider acceptance exists.

1. **Bound every relay cleanup path.** In mcp-relay.ts the late-start callback
   and terminated-after-await branch call kill/disconnect through unbounded
   Promise.allSettled. Early overflow before the background handle arrives plus
   a hanging kill/disconnect can prevent manager finally from killing the
   sandbox. Use one idempotent bounded cleanup for normal/late handles, prompt
   disconnect and bounded kill; preserve the existing sandbox lifecycle.
   Regress early overflow/start timeout and late handles with stalled operations,
   including cancel while starting. Do not add a new cleanup service.
2. **Terminate rejected provider bodies.** Non-OK HTTP and oversized
   Content-Length throw before body cleanup, then clear the deadline. A slow
   endless429/503 or oversized200 response can retain a connection after its
   slot is released. Abort/cancel rejected bodies boundedly on every exit,
   preserving one attempt and consumed reservation. Use real local HTTP/body
   fixtures proving teardown, not only finite Response strings/category checks.
3. **Validate faithful provider shapes and batch identity.** Current array-only
   checks accept results:[null] as successful null metadata and silently slice
   inconsistent result sets. Validate the official observed/SDK response shapes
   before normalization, retaining legitimately nullable metadata. Associate
   fetch successes/errors with canonical requested URLs; reject malformed,
   unexpected, duplicate or inconsistent rows instead of inventing success.
   Preserve already fixed error URLs, originalBytes/reasons and Unicode fitting.
   Apply the escaped whole-response budget to SEARCH too, before a nominal
   provider success can become downstream relay teardown. Keep deliberate typed
   oversize behavior for metadata that cannot fit. Fixtures must match actual
   schemas and cover null/malformed/mixed batch/Unicode+escaping. Existing local
   prerequisite evidence and official SDK types suffice; no paid discovery.
4. **Finish relay bounds.** Every complete AND partial input frame must respect
   the encoded16KiB limit before parsing; a complete20KiB newline frame currently
   bypasses the leftover-only check. Handle non-object JSON safely. Replace the
   guest stdin readline materialize-then-check boundary with bounded incremental
   framing. Give serialized sendStdin a deadline and use ONE startup cutoff
   (10s/task remainder) across node check, files, background handle and ready,
   rather than resetting10s per phase. Test coalesced oversized/split/unterminated
   frames, stalled writes, combined startup delays and actual SDK retained-output
   stop/disconnect behavior. Preserve the honest bounded chunk-overshoot limit;
   do not claim callback parsing alone bounds SDK retention.
5. **Refuse known-dead relay before paid launch.** Manager only checks failed()
   after native completion. If relay exits after ready while runner files/chmod
   are pending, it still dispatches the credentialed CLI. Check relay health at
   the actual commands.run boundary alongside cancellation; return
   WEB_CAPABILITY_FAILED, revoke and clean up without injecting FM. Add a causal
   test of exit between ready and dispatch with zero native calls.
6. **Portable lock and actual Node minimum.** New public dependency tarballs
   still resolve to private pkg.sbercloud.tech URLs. Use verified public-registry
   URLs with unchanged integrity, then clean-install/build. The resolved
   @hono/node-server2.1.5 requires Node>=20 while the guest check/build target
   claim18. Align the actual minimum (or choose a genuinely compatible pinned
   dependency); no image rebuild or runtime upgrade is automatically required.
7. **Wire the new DB tests into the canonical runner.** scripts/test-db.mjs
   omits web-budget-db.test.ts and web-capability-db.test.ts; ordinary API skips
   them under RUN_DB_TESTS. Add both to the existing serialized file list,
   preserving intentional in-file transaction concurrency.
8. **Fix authenticated ownership-negative readiness.** e2e/mcp-web.spec.ts
   registers the second user and immediately requests the first user's task and
   artifact. Wait for actual authenticated navigation/session, as the first
   registration already does. Keep exact403 assertions; no sleep/retry/skip or
   401-or403 weakening. Run the whole scenario including cancellation.
9. **Add missing causal host/DB race proof.** Exercise createTaskWebCapability
   with real receipts/task state and controlled provider: two-per-task/four-per-
   service saturation causes busy with zero extra reservation/dispatch; cancel
   after reservation before dispatch; revoke during body delivery; stale
   generation refusal; reconciliation preserves active matching generations and
   marks terminal/replaced ones unknown; key/policy change and deletion preserve
   sums. Assert retained units, no stale guest delivery and actual abort.
   The browser currently cancels only after both tools finish, so it is not
   evidence of in-flight provider cancellation. Use deterministic local fixtures,
   not paid probes or a new test platform.

Scope decisions: overlapping reservation may linearize at the active task read;
retaining admitted units through pre-send cancellation is allowed. Do NOT invent
a stronger no-debit-after-cancel-commit guarantee or new lock framework without
a demonstrated violation. Completed duplicate metadata plus explicit
outcome_unavailable and no redispatch is acceptable: no new full-content cache
is required. Ordinary offline recipe MCP behavior must remain unchanged; keep
the final web-enabled conflict guard, not a global MCP ban. Preserve the final
structured source metadata/UI fix and current context/readiness/history guards.

Return exact source and honest test evidence. Root will run Prisma/API/DB/browser
checks if the known checksum403 still blocks your environment. Do not repeat
unchanged downloads, bypass TLS/integrity, edit accepted evidence hashes or run
real provider/E2B calls. API --maxWorkers=2 is permitted with unchanged tests and
timeouts. Add only focused helpers/tests within the existing boundaries; check
new public names against actual source. No additional owner approval is needed.
