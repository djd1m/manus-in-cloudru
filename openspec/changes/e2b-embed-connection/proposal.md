# Support the private E2B Embed proxy topology

Current config requires a domain even though Embed exposes separate control API and sandbox proxy URLs. Extend the existing SDK factory/config boundary, preserving native private-domain routing, BYOK and task lifecycle. Add no new service or cloud deployment.

Source evidence: public Embed compose exports API:3000 and sandbox:3002; SDK2.46.1 recognizes sandboxUrl. Current root is investigating the existing protected SSH route separately. API key/template IDs remain operator configuration, never public defaults.
