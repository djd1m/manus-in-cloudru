# web-workspace: architecture seam

Adapt current routes and components, retain existing session/API integration, and use Copilot visual tokens with system fonts. Place personal settings at /settings; keep task routes. Verify an actual local browser journey using explicit demo sandbox execution.

Canonical modules and test files are listed in 06_implementation_plan.md. API owns authentication and durable data; browser receives safe view models; sandbox receives scoped execution input. No additional distributed service is introduced.
