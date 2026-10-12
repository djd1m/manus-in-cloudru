# S5 official REST prerequisite — 2026-10-12

[Sanitized receipt](../../docs/evidence/tinyfish-rest-prerequisite.json). **PASS for host REST contract only:** one synthetic search and one fetch of `https://example.com`, no retries. This follows the host-provider ADR; it does not classify hosted MCP as broken or activate the guest/application capability.

Installed official TinyFish SDK0.8.0 resource implementations supplied endpoint/method/header and request/response schema contracts; installed CLI0.49.0 standard getApiKey supplied the existing credential in process. A small operational fetch driver enforced fixed endpoints, redirect:error,30-second whole-request deadline including body, and1MiB response bound. No SDK retry wrapper was used. Both complete bodies reached remote EOF **before local abort/cancel**, then JSON parsed and passed the official SDK response schemas. Credential values, raw synthetic query/results/snippets/page text, provider headers and account data were not persisted.

| Operation | Verified request fields | Actual response structure | Result |
| --- | --- | --- | --- |
| GET `https://api.search.tinyfish.ai/` | querystring; include_domainsstring; pagenumber; no nested fetch | query, results[], total_results, page; result has position/site_name/snippet/title/url | HTTP200,10results,3244bytes,2832ms |
| POST `https://api.fetch.tinyfish.ai/` | urls single public URL; formatmarkdown; include_html_head/links/image_linksfalse; per_url_timeout_ms10000 | results[], errors[]; result has url/final_url/title/description/language/text/author/published_date/latency_ms/format | HTTP200,1result/0errors,403bytes,1292ms |

The receipt contains structural descriptors, response hashes and at most two public source URLs per operation. Null description/author/published_date are observed valid values; do not require them to be populated. Search snippets are distinct from fetched page text. `errors[]` was empty, so per-URL failure shape was not live-tested. No batch, pagination, account quota/no-overage, cancellation races, private-target/redirect enforcement, hosted MCP, guest relay, four-runtime MCP clients or application acceptance is established here.

No application, env, credential storage, VM, sandbox or firewall was changed. TLS verification explicitly enabled with the approved corporate CA. Only the two authorized provider operations were issued; no account/wallet/automation calls.

Local inspected sources: `/opt/homebrew/lib/node_modules/@tiny-fish/cli/node_modules/@tiny-fish/sdk/dist/search/index.js`, `search/types.js`, `fetch/index.js`, `fetch/types.js`, `_utils/client.js`; standard accessor `/opt/homebrew/lib/node_modules/@tiny-fish/cli/dist/lib/auth.js`. Operational script `/tmp/tinyfish-rest-prerequisite.mjs`.
