# Cloud.ru Manus — delivery status

The Next.js/Fastify/Prisma application reuses the ManusRU task flow, removes payments, and provides personal Cloud.ru FM settings, private E2B execution, events, results and owner-only artifact downloads. One bounded operator-owned live QA run now complements the local tests.

| Feature | Implementation/review | Verification mode | Live QA scope |
| --- | --- | --- | --- |
| BYOK FM, AC-101–104 | implemented, independent review completed | local API/crypto tests and real PostgreSQL; live QA saved its own FM key | Key save and FM-backed task passed; broader key management unverified |
| E2B/tasks/artifacts, AC-201–205 | implemented, independent review completed | local SDK/lifecycle tests and controlled demo; live existing VM via protected tunnel | Tiny FM task, browser stream, 37-byte artifact, invalid-key failure and cancellation passed |
| Embed transport, AC-401–405 | implemented, independent review completed | local validation/SDK fixture and live API/proxy route | Existing tagged template and two forwarded endpoints passed |
| Workspace compatibility, AC-501–503 | implemented, independent review completed | local failure/cleanup tests and live directory repair | Fixed paths, bounded repair, file operations and kill passed |
| Web, AC-301–304 | implemented, independent review completed | local browser E2E and live QA UI | Registration, settings, task/result/download passed; mobile and cross-user checks remain local E2E |

Exact commands, modes and current snapshots: [verification receipts](evidence/feature-hashes.json). Acceptance mapping: [OpenSpec](../openspec/changes/cloudru-manus-web/acceptance-map.md). Review: [independent review](evidence/independent-review.md). Tool installation/memory: [tooling setup](evidence/tooling-setup.md).

The [operator live summary](evidence/e2b-live-summary.json) ties together [transport](evidence/e2b-live-transport.json), [workspace](evidence/e2b-live-workspace.json), [reviewed UI diagnostic](evidence/e2b-live-ui.json) and independent [SDK cleanup inventory](evidence/e2b-live-cleanup.json). The QA script deleted its own user, tasks and FM settings; the separate SDK inventory found zero running sandboxes before and after. This does not prove forensic erasure, arbitrary internet access, production isolation or reliability across users and failures. The first UI attempt timed out in settings before task creation and cleaned its QA row; the second passed after an owned web restart and hardened waits, without isolating the first timeout's cause.

The existing E2B VM was reused. An owner-authorized SSH ingress rule for the current workstation was added while preserving the prior rule; no new VM, storage volume or public IP was created, and there was no VM reboot or public E2B port. The local tunnel is managed by its own LaunchAgent; web and API are not automatically started by it. The API Docker image built, started with health 200 and complete private configuration, and had zero findings in the recorded runtime audit. The live browser/FM run used the native local web/API on ports 3210/4210 through SSH forwards 4300/4302; no live E2B command or FM task was tested from the Docker image. This is not a production deployment claim. Earlier Docker receipts that say “no live E2B” describe their own earlier preflight scope.

Autopilot submission failed because only corporate GitLab URLs are accepted. Local development used GPT-6 Sol coders and GPT-6 Astra planning/review. The local PostgreSQL and UI previews use separate ports and do not change Copilot services. Startup/test commands: [README](../README.md).
