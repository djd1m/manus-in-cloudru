# byok-fm: architecture seam

Store a single encrypted settings record per user in existing PostgreSQL; authenticate through existing sessions. Use AES-256-GCM with user AAD, fixed FM endpoint and server-held encryption key. Keep plaintext scoped to execution; return only {configured, model, updatedAt}.

Canonical modules and test files are listed in 06_implementation_plan.md. API owns authentication and durable data; browser receives safe view models; sandbox receives scoped execution input. No additional distributed service is introduced.
