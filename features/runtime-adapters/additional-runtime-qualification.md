# Additional runtime qualification backlog

Recorded 2026-10-16 after the owner's question about pi.dev and DeepSeek Harness.

## Queue and scope

These candidates follow the current S5b managed-web implementation for Codex, OpenCode and Hermes. They are not implemented adapters and have no E2B acceptance evidence in this project. Existing Claude/Codex/OpenCode/Hermes acceptance does not establish their compatibility.

| Candidate | Identification | Current state |
| --- | --- | --- |
| pi.dev | Owner named pi.dev; official source and pinned release to be verified before a probe | Qualification queued; no install or E2B run performed |
| DeepSeek Harness | Owner confirmed https://github.com/deepseek-ai/deepseek-harness | Qualification queued; native-source research in progress; no install or E2B run performed |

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
