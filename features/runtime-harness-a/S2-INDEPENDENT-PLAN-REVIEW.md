# Independent S2 pre-code review

2026-10-12. Reviewed refreshed `S2-AUTOPILOT.md` against accepted S1 product main `8ff8c93` / remote `7b42229`, the shared snapshot/selection/library code, parent requirements/domain/architecture and approved source-first simplification. Project memory recalled. No product code, S1 evidence/manifest or current-behavior docs changed.

**GO for S2 Autopilot GPT-6 Sol implementation dispatch**, once root publishes the exact source SHA containing accepted S1, refreshed brief and this review and verifies the recorded K1/K2 gates apply. This is a plan verdict, not approval of an uninspected importer implementation or S2 acceptance.

## Contract corrections resolved

- Ordinary public repository, branch and tag URLs are accepted through one source field. The server resolves provider metadata to a full commit before fetching content; confirmation never refetches. No user SHA-discovery step is required. Ref/path ambiguity gets one bounded clarification or a precise refusal.
- Replacement checks both expected revision and original name, preserving accepted S1 rename semantics. Current name and overlay remain atomic unless the user explicitly changes display name; source replacement cannot overwrite a concurrent rename or instruction edit silently.
- Optional preview display name now has a concrete metadata-only confirmation field. Confirmation stores a normalized fingerprint/result, returns the same result for identical retries, and rejects changed name/entry/digest with 409. Ownership precedes idempotency disclosure.
- Snapshot v2 explicitly pins selected source entry paths as well as source digest and exact overlay. Existing null/v1/manual tasks remain readable; unknown legacy source data is not invented.

## Security and practical testability

The plan names the right enforcement points. All provider metadata, redirects and archive reads share one aggregate deadline/request/byte budget; DNS validation is bound to the actual HTTPS connection while preserving hostname verification. Host adapters are bounded to public GitHub/GitLab.com, do not inherit credentials, and cannot turn provider-returned URLs into a general fetch proxy. Connection-binding and aggregate-budget tests are required rather than URL-only mocks.

Upload/archive boundaries count actual streamed/expanded bytes and entries, reject path/link/collision/corruption cases, and never execute imported content. Immutable durable sources and owned expiring previews permit exact confirmation without another network read. Owner locking covers confirmation idempotency and source replacement races. Retention rules protect sources still referenced by revisions/tasks. Tests use real PostgreSQL for those guarantees.

S2 distinguishes recognized passive instruction sources from retained executable/unknown sources. The latter are rejected in both selection and default paths before sandbox allocation. Passive file trees are staged beneath a server-chosen non-discovery root; managed context points to selected entry and references while keeping overlay separate. This is an instruction-source bridge, not native plugin installation or a safety certificate. The accepted trust boundary for user instructions remains intact.

The UX stays within approved A: no composition CSVs, no mandatory metadata for catalogue, one ordinary URL field, short read-only preview, truthful preparation-required reasons, and explicit use/default selection after adding. Failure, expiry, retry, keyboard/mobile focus and reload are required paths rather than deferred polish. Bundled catalogue files must work from production build output, not only source-working-directory development.

## Gates after implementation

1. Independent returned-code review must inspect the actual HTTPS connector, redirect handling, parser streaming/abort behavior, path checks, source/confirmation transactions and sandbox staging. Passing fixtures cannot replace inspection of those boundaries.
2. Root runs final source-head tests: API/sandbox/web, real DB, applicable browser scenarios, typecheck/build and docs checks. Existing S1 owner/model/conflict/task/artifact behavior must remain intact. Record environment blockers explicitly.
3. Fresh live task evidence must show the selected imported instruction entry and a sibling reference being read and a unique fixture marker appearing in the downloaded artifact, with cleanup observed. DB/UI presence or fake sandbox writes alone cannot close real consumption.
4. Only tested S2 behavior updates current OpenSpec/evidence. Keyless recipes, executable native activation, other runtime adapters and external MCP activation retain their separate S3–S5 gates.

No unresolved pre-code blocker remains in the amended S2 brief. Arbitrary private hosts, credentials, universal installers, new services and additional runtime activation are neither required nor implicitly authorized by this GO.
