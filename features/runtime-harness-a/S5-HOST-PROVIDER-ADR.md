# S5 amendment — host uses TinyFish Search/Fetch REST

Status: accepted by root for future S5 implementation, 2026-10-12, after project recall and independent Astra review; no code/provider activation. Supersedes only the proposed host→TinyFish hosted-MCP hop. Runtime→managed guest MCP→SDK relay→host capability service remains unchanged.

## Decision

Use TinyFish's official Search and Fetch REST operations behind the host's narrow provider adapter. Runtimes still receive exactly two MCP tools, `search` and `fetch_content`, with product-owned descriptions and schemas. The operator provider key stays server-side. The owner's required runtime MCP experience does not require the independent host/provider hop to speak MCP.

Hosted MCP remains an optional future provider transport, not a prerequisite or claimed broken service. Recent inconclusive hosted-MCP diagnostics do not establish a provider fault. This decision removes an unnecessary second initialize/session/discovery/protocol layer for two fixed operations; it is not an auth or network bypass. No need to expose or call the provider's automation/wallet/account tools.

## Inspected official implementation evidence

Local installed `@tiny-fish/cli` 0.49.0 delegates search/fetch to its `@tiny-fish/sdk` 0.8.0 dependency:

- `dist/lib/client.js` searchQuery→client.search.query and fetchContentGet→client.fetch.getContents.
- SDK `dist/search/index.js` performs GET with validated query/filter parameters and validates searchQueryResponseSchema.
- SDK `dist/fetch/index.js` performs POST with validated URL/content options and validates fetchResponseSchema, including result/error handling.
- SDK `dist/_utils/client.js:9–44,61–66` defaults these operations to `https://api.search.tinyfish.ai/` and `https://api.fetch.tinyfish.ai/` respectively, using `X-API-Key`. With a caller-supplied baseURL it switches to `/v1/search` and `/v1/fetch`; do not confuse that override form with the default product endpoints.

Evidence root: `/opt/homebrew/lib/node_modules/@tiny-fish/cli/`, SDK beneath `node_modules/@tiny-fish/sdk/`. These are read-only inspected shipped sources, not a new provider call or assertion that all current API versions are equivalent. Root's earlier successful installed-CLI operations are corroborating operational evidence, not full application acceptance.

## Implementation constraints

Reuse official pinned request/response schemas where practical, with a stricter product allowlist. Search accepts query/purpose/approved basic filters; reject nested `fetch` and unknown fields. Fetch supports explicit URLs and bounded output/freshness options only. REST and hosted-MCP schemas differ: do not copy MCP-required booleans blindly into REST or forward the whole guest object. Preserve partial per-URL errors, original/final URL, fetchedAt and truncation/source attribution.

Do not spawn the CLI from the backend or inherit its credential discovery/config files. A small typed abortable HTTP adapter sends only the two fixed requests with the backend-managed key and no arbitrary baseURL/redirect credential forwarding. A direct adapter is justified if the SDK public operation cannot expose the needed cancellation/body bound: inspected SDK resource methods accept only params, while its default client uses a 600000ms timeout and two retries. Do not silently inherit those defaults. If using the SDK itself, prove zero implicit retries, bounded remaining-task timeout, cancellation and response-size enforcement at the actual operation boundary.

All existing host policy remains: authenticated bound task/relay generation, exact two-tool allowlist, URL input rules, provider-side redirect/DNS trust limitation, atomic global/task reservations before each attempt/URL, no refund of unknown outcome, explicit cancellation without upstream billing guarantee, bounded responses and server-only secrets. Upstream auth/quota/no-overage/account readiness are still activation prerequisites.

## Acceptance change

Replace the hosted-MCP tools/list/auth gate for this hop with a pinned REST contract receipt: authorized root search and fetch success, actual response/partial-error shapes, auth/quota/transient error mapping through fixtures where live forcing is inappropriate, timeout/cancel/body bounds and reservation accounting. Do not test credential failures with someone else's key or invoke billing features.

Keep real MCP initialize/list/call/error tests at **our guest endpoint**, and real runtime→guest MCP→relay→host REST→native result→cited artifact checks across the four accepted runtime adapters. Existing SDK relay transport proof remains transport-only. No provider/cross-runtime acceptance or new infrastructure is claimed by this amendment.

## 2026-10-13 operational amendment — shared-account bounded pilot

Root selected this policy within the user-authorized implementation scope; no new user approval/account-creation gate is introduced. The existing approved host credential may be shared with CLI/other applications. Use it through the approved host secret mechanism, never subprocess CLI discovery/spawning or guest injection. A stable nonsecret operator account identity survives key rotation.

Initial product caps are20 search attempts/30 fetchedURL units per task and a finite shared service allocation100 search/100 fetchedURL units, deliberately configurable upward without resetting consumed totals. These are service-local attempt limits; other account users and provider billing/overage behavior remain outside that accounting. No dedicated/unfunded account or proved provider no-overage control is required as an additional blocker, and no free-tier/billing guarantee is claimed. This supersedes the earlier account/no-overage prerequisite wording and the corresponding provisional review recommendation for this MVP; the earlier search/fetch/probe observations remain unchanged.

Root accepts TinyFish's independent target DNS/redirect trust limitation. Host rejects unsafe URL forms and connects only to fixed provider endpoints; final_url inspection does not prove remote forbidden fetch prevention. No custom crawler/proxy is added. Strip ordinary URL fragments before canonicalization/deduplication; HTTPS-only MVP remains.

At current bounded scale, one account-policy row lock plus indexed reservation receipts is sufficient: derive task/account consumed sums under that lock, compare caps, insert once. No separate mutable task/global counters or refund platform. Accounting receipts survive task deletion; key rotation, policy revision and process restart never reset totals. Remaining gates are actual accepted S3/S4 integration, concrete plan/code review and protocol/budget/all-runtime implementation acceptance, not another account-approval flow. Detailed defaults: features/mcp-web-access/OPERATIONAL-POLICY.md.
