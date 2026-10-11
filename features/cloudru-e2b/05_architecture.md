# cloudru-e2b: architecture seam

Reuse the E2B factory and Claude parser; parameterize self-hosted endpoint and template, use research run-agent with per-task FM env. Collect bounded durable artifacts before final state and cleanup. Provide explicitly selected demo adapter for local product acceptance.

Canonical modules and test files are listed in 06_implementation_plan.md. API owns authentication and durable data; browser receives safe view models; sandbox receives scoped execution input. No additional distributed service is introduced.
