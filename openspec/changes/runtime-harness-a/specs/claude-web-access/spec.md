# Claude web access — S5a scoped contract

2026-10-15: source `4af6bef3a49d463b189ee828b5c4e9da00c60aab` independently reviewed and locally verified, with scoped actual Cloud.ru E2B/TinyFish PASS. Product4af6bef was accepted/published as54c314 after integrated gates and separately activated. The observed integration baseline on2026-10-15 is S5a54c314; current verification follows generated feature-hashes/docs:check, activation follows operations receipts. [Validation ledger](../../../../../docs/evidence/claude-web-access-validation.md) separates these states.

## AC-059 — Owned Claude capability and truthful availability
Only ordinary owned Claude user tasks receive a host-captured managed web binding when operator policy permits. Guest arguments cannot select account, owner or generation. Personal readiness checks and other runtimes receive no web authority. UI exposes runtime/policy/exhaustion availability without implying that an unconfigured runtime can browse.

## AC-060 — Strict operations and complete provider responses
Expose only search(query) and fetch_content(urls), with bounded strict arguments and canonical public HTTPS URLs. Fixed TinyFish endpoints use the host-held credential; no arbitrary headers, provider endpoint, redirect or automatic retry. Validate complete response schemas and requested-URL identity before normalization; preserve nullable metadata and per-URL failures. Truncated text is explicitly marked, never presented as a complete page. Host retrievedAt is not origin freshness.

## AC-061 — Durable accounting and request identity
Account-row locking makes reservation atomic across owners/workers. Task limits are20 search attempts/30 fetched URL units; initial operator account allocation is100/100. Same request ID and canonical arguments cannot redispatch; changed arguments conflict. Completed duplicates may return explicit outcome_unavailable with safe metadata rather than cached content. Every admitted reservation remains consumed, including pre-send cancellation/unknown outcome. Task deletion, key rotation, policy revision, generation and restart do not reset sums. These are product-attempt limits, not billing/free-allowance guarantees.

## AC-062 — Concurrency, revocation and recovery
At most2 host calls per task and4 per service process; excess is busy without new reservation or provider dispatch. Revocation before send or during body delivery aborts local transport and suppresses stale results while retaining units. Reconcile proven-dead/replaced generations to unknown without replay/refund, preserving active matching generations. Local cancellation does not prove upstream work/billing stopped.

## AC-063 — Bounded processing and qualified SDK transport
One startup deadline and one whole-attempt body deadline stay inside task time. Upstream body is limited to1MiB; encoded input frame16KiB and response256KiB; fetch text64KiB per URL/192KiB combined. Errors/overflow are explicit. Known-dead relay prevents credentialed native dispatch; late handles and cleanup remain bounded. The8MiB consumed-traffic guard is **not a hard SDK retained-memory/RSS bound**: buffering precedes callbacks, and no deployed small-chunk maximum is established. Acceptance is limited to the operator-controlled localhost pilot and trusted E2B endpoint, not hostile-endpoint/tenant isolation. [Operational qualification](../../../../../features/mcp-web-access/OPERATIONAL-POLICY.md) governs expansion of this trust scope.

## AC-064 — Native results, source links, artifacts and cleanup
Native tool calls/results retain identity and bounded structured source URLs; UI source links survive clipped display text. Artifacts remain owned/downloadable and authenticated foreign access is403. Actual S5a QA observed managed native search+fetch with completed1/1 receipts and a1268-byte artifact citing the returned fetch URL. Its textual search description is not evidence of an exact returned-search-URL citation. Separate live enabled-relay cancellation used zero provider requests; in-flight provider abort is proven only by local controlled tests. All three QA sandboxes were confirmed404 with zero active work at postflight.

TinyFish independently resolves target DNS/redirects; input filtering does not establish provider-side private-target isolation. No all-runtime web, arbitrary plugin, hard SDK RSS, origin freshness or no-overage claim. Source integration is not main-service enablement.

Observed integration baseline on2026-10-15: [S5a54c314 cutover](../../../../../features/operations/s5a-release-staging/CUTOVER-RECEIPT.json). Current integrated verification requires the generated [feature-hashes record](../../../../../docs/evidence/feature-hashes.json) and `npm run docs:check`; any subsequent activation requires its own operational receipt.
