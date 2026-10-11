# cloudru-e2b: requirements

- AC-201: Live sandbox factory receives explicit self-hosted endpoint/domain/template/control credential; never silently uses public hosted defaults.
- AC-202: Only owner FM credential/model enters the sandbox; research-compatible run-agent emits parsed events even across chunk boundaries.
- AC-203: CLI rejection/nonzero exit produces failed state; sandbox cleanup runs on success, failure and cancellation.
- AC-204: Artifacts are collected durably before terminal completion and sandbox kill; owner-only downloads survive sandbox deletion.
- AC-205: Demo mode is explicit and identified; missing live configuration fails clearly; live acceptance remains pending without measured Cloud.ru execution.

Out of scope: deploying Cloud.ru infrastructure, payments, multi-provider agent engines, production-readiness claims.
