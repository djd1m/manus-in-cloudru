# Requirements

- AC-401: Live configuration supports explicit E2B_API_URL and E2B_SANDBOX_URL with no E2B_DOMAIN; API key and explicit template remain required. Domain mode remains valid with an explicit private domain and no sandbox proxy URL.
- AC-402: Both URLs accept only HTTP(S), reject embedded credentials/query/fragment and hosted e2b.app/e2b.dev names after case/trailing-dot normalization; optional domain receives the same hosted-name rejection. HTTP loopback SSH forwards remain usable.
- AC-403: The E2B factory forwards explicit apiUrl and sandboxUrl to SDK 2.46.1; domain is optional only in explicit proxy mode. The control credential remains outside sandbox env; missing transport fails closed instead of selecting public endpoints or demo.
- AC-404: Operator-specified template selection, including a verified tag when present, is forwarded unchanged; no historical template/build ID is a runtime default. A manifest buildId is provenance, not automatically a template tag or proof of the running build.
- AC-405: Readiness reports configuration completeness only. Tests prove proxy/domain forwarding and invalid/missing configuration without claiming reachability or a live sandbox run. Operational evidence distinguishes tunnel, API, command/file traffic and FM execution.

Non-goals: cloud resource mutation, opening public ports, a new runtime/architecture, automatic resource discovery, adding secret-management APIs, or production-readiness claims.
