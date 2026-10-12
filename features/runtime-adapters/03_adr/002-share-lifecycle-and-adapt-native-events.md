# ADR-002: Share execution lifecycle and preserve native event semantics

## Status
proposed; revisit if actual native runtime requires a materially different process boundary that existing lifecycle cannot represent.
## Context
Four launchers work natively, but product runner/parser is Claude-specific. Tool failure can recover; OpenCode's completed status can contain exit17, Claude success subtype can contain is_error:true, Hermes lacks native call IDs. FR-1/FR-6/FR-8 need genuine runtime behavior without four platforms.
## Drivers and alternatives
| Option | Benefit | Cost |
| --- | --- | --- |
| One S3 lifecycle with focused native argv/profile/parser adapters | shared ownership/deadline/cleanup/artifacts; exact semantics | per-runtime fixtures/proofs still required |
| Four copied sandbox managers | immediate independent customization | four divergent cleanup/auth/deadline implementations |
| Generic text/exit0 parser | smallest code | fabricated completion/correlation and lost tool errors |
## Decision
Reuse accepted S3 lifecycle/source/preparation; adapter owns only native config/discovery/argv/parser. Require observed terminal+CLIexit, retain recovered tool errors and actual IDs; Hermes no-ID results unpaired. Derived synthetic fixtures preserve observed structure and declare descriptor replacement provenance. Native skill roots tested singly; no universal plugin converter.
## Consequences
Accepted downside: per-adapter maintenance and incomplete error taxonomy until more real shapes exist. Generic unknown-native failure remains honest. No extra service/queue; existing source and gateway preserved. Root/reviewer reassess after each runtime's first personal-check/task/artifact/cancel acceptance. Unknown Hermes source version is retained, not manufactured attestation.
## Confirmation
Method: per-runtime derived fixture/chunk tests, lifecycle regression and actual selected-source task. Owner: coder tests, Astra review, root live. Success: no fallback, correct recovered/fatal distinction, exact artifact and owned cleanup; unknown IDs never falsely correlated. Monitoring: fixture corpus tied to runtime version. Final test paths and exports intentionally deferred to accepted S3 integration and K2; no gate PASS asserted now.
