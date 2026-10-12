# ADDED Requirements

## Requirement: AC-401
The system SHALL satisfy: Live configuration supports explicit E2B_API_URL and E2B_SANDBOX_URL with no E2B_DOMAIN; API key and explicit template remain required. Domain mode remains valid with an explicit private domain and no sandbox proxy URL.

## Requirement: AC-402
The system SHALL satisfy: Both URLs accept only HTTP(S), reject embedded credentials/query/fragment and hosted e2b.app/e2b.dev names after case/trailing-dot normalization; optional domain receives the same hosted-name rejection. HTTP loopback SSH forwards remain usable.

## Requirement: AC-403
The system SHALL satisfy: The E2B factory forwards explicit apiUrl and sandboxUrl to SDK 2.46.1; domain is optional only in explicit proxy mode. The control credential remains outside sandbox env; missing transport fails closed instead of selecting public endpoints or demo.

## Requirement: AC-404
The system SHALL satisfy: Operator-specified template selection, including a verified tag when present, is forwarded unchanged; no historical template/build ID is a runtime default. A manifest buildId is provenance, not automatically a template tag or proof of the running build.

## Requirement: AC-405
The system SHALL satisfy: Readiness reports configuration completeness only. Tests prove proxy/domain forwarding and invalid/missing configuration without claiming reachability or a live sandbox run. Operational evidence distinguishes tunnel, API, command/file traffic and FM execution.

### Scenario: Embed through two protected forwards
- GIVEN an explicit control API and sandbox proxy on separate loopback ports, a control key and owned template selector, with no domain
- WHEN config is validated and a fake SDK factory captures creation options
- THEN both URLs and selector are forwarded exactly and readiness reports complete; no connectivity claim follows

### Scenario: Missing or unsafe transport
- GIVEN neither proxy URL nor private domain, or a URL with credentials/query/hash/forbidden normalized hosted name
- WHEN live configuration is consumed
- THEN it is rejected or reported incomplete before sandbox creation; public SDK defaults and demo fallback are not selected

### Scenario: Native private-domain compatibility
- GIVEN explicit API URL, private domain, key and template with no proxy URL
- WHEN the existing factory runs against a capturing SDK
- THEN private domain routing stays configured and the management key is absent from envs

### Scenario: Provenance and live evidence
- GIVEN an operator-supplied template selector with a verified tag and a separately recorded buildId
- WHEN the app creates a sandbox
- THEN selector text is preserved; manifest buildId is not invented as tag, and live success requires observed API/create/commands/files/cleanup rather than config alone
