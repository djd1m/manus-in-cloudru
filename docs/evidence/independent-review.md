# Independent review — 2026-10-12

Planner/reviewer: GPT-6 Astra. Coders: GPT-6 Sol, separate agents for backend and web. Autopilot GitHub admission was rejected; no remote task started.

Reviewer inspected runtime code, OpenSpec, regression tests, SDK2.46.1 options, template contract and drift guard. Final reviewed scope has no open HIGH/BLOCKING findings. Reviewer did not run tests; actual command receipts are recorded separately by the root executor.

Closed findings: model-only settings update/delete race; stale user/task HTTP responses and old WebSocket callbacks; delayed artifact hydration; result loss after500 events; decoded JSON/key filename leakage; persisted demo provenance; authoritative completion/failure and event transactions after cleanup; pending deletion and interruption races; WebSocket completion/close during handshake.

Guard fixes: exact acceptance IDs and test-path sets, source/doc hashes, shared runtime/contracts, manifest/map/tasks, root scripts and E2B template inputs. Semantic correctness still requires review.

At this initial code-review checkpoint, limits were local unit/inject tests, real local PostgreSQL and browser E2E with an explicit controlled synthetic sandbox. Live Cloud.ru/E2B/FM and the private template build had not been checked; the first SSH probe timed out. No cloud resource or security group had changed at that checkpoint. Docker validation was separately reported.

Follow-up on 2026-10-12: the independent reviewer inspected the E2B Embed transport, bounded workspace permission repair, exact `CommandExitError` handling and the live UI diagnostic script before execution, with no open HIGH/BLOCKING code finding in that scope. The root executor later added the owner-authorized workstation SSH ingress rule, reused the existing VM and tagged template, and recorded a bounded live FM task, browser stream, artifact, invalid-key failure, active cancellation and zero-after SDK sandbox inventory. See [operator summary](e2b-live-summary.json), [UI receipt](e2b-live-ui.json) and [cleanup inventory](e2b-live-cleanup.json). The reviewer did not execute the live task. The first UI attempt timed out in settings before task creation; its cause was not isolated. These receipts do not certify production reliability, complete network isolation or forensic erasure.
