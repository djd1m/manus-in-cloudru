# Additional runtime qualification backlog

Recorded 2026-10-16 after the owner's question about pi.dev and DeepSeek Harness.

## Queue and scope

The owner placed both candidates in the backlog on 2026-10-17. Resume only after (1) real E2B runtime/web acceptance and (2) independent final review, OpenSpec drift reconciliation, publication and activation of the current S5b release. They are not implemented adapters and have no E2B acceptance evidence in this project. Existing Claude/Codex/OpenCode/Hermes acceptance does not establish their compatibility.

| Candidate | Identification | Current state |
| --- | --- | --- |
| pi.dev | Owner named pi.dev; preliminary official-source research and release pin are recorded in `additional-runtime-research.md` | Deferred; no install or E2B run performed |
| DeepSeek Harness | Owner confirmed https://github.com/deepseek-ai/deepseek-harness; preliminary official-source research and release pin are recorded in `additional-runtime-research.md` | Deferred; no install or E2B run performed |

## Required qualification

1. Identify official source, license, pinned executable/package and compatible FM API configuration. Use the owner's supported Cloud.ru FM model; do not assume DeepSeek Harness requires a DeepSeek model.
2. Establish noninteractive invocation, task output/events, actual cancellation and deadline behavior.
3. Check native harness/skills installation semantics and preparation without user credentials.
4. Verify native MCP support and the existing managed TinyFish search/fetch transport, effective configuration guards and optional offline behavior.
5. Perform a bounded real E2B task with user isolation, result/artifact download, a controlled failure and sandbox cleanup; count failed/unknown admissions and preserve evidence.
6. Decide whether an adapter is viable before implementation. New product code remains corporate Autopilot GPT-6 Sol; planning and independent review GPT-6 Astra. Keep the current S5b coding path moving independently.

No new VM, package installation, provider/model call or product behavior change is authorized by this backlog document itself; operational bounds belong to each concrete qualification plan.

## Research quota rule

Owner clarified 2026-10-16: use native web research and official sources; reserve TinyFish quota for actual E2B tests. Do not use TinyFish CLI or API for general research.
