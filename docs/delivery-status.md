# Cloud.ru Manus — delivery status

Web implementation is prepared locally. Existing Next.js/Fastify/Prisma/task components are reused; payments removed; personal FM settings, private E2B adapter, task events, results and durable owner-only downloads are implemented.

| Feature | Implementation/review | Verification mode | Live Cloud.ru |
| --- | --- | --- | --- |
| BYOK FM, AC-101–104 | implemented, independent review completed | local API/crypto tests plus real PostgreSQL | NOT-CHECKED |
| E2B/tasks/artifacts, AC-201–205 | implemented, independent review completed | SDK seam/lifecycle tests plus real PostgreSQL and controlled browser demo | NOT-CHECKED |
| Web, AC-301–304 | implemented, independent review completed | unit race tests and actual browser/UI flows | NOT-CHECKED |

Exact commands, modes and current snapshots: [verification receipts](evidence/feature-hashes.json). Acceptance mapping: [OpenSpec](../openspec/changes/cloudru-manus-web/acceptance-map.md). Review: [independent review](evidence/independent-review.md). Tool installation/memory: [tooling setup](evidence/tooling-setup.md).

Live task execution needs operator-owned private E2B API/domain/control key, built compatible template and user FM credentials. The read-only SSH probe of the retained PoC timed out; no guest commands ran. Browser demo results cannot establish live provider execution, internet browsing or production network isolation. No cloud resources were created, changed or removed.

Autopilot submission failed because only corporate GitLab URLs are accepted. Local development used GPT-6 Sol coders and GPT-6 Astra planning/review. The local PostgreSQL and UI previews use separate ports and do not change Copilot services. Startup/test commands: [README](../README.md).
