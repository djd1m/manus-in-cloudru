# Research inputs and limits

Read existing source-first simplification, harness-import README/runtime compatibility and mcp-web-access acceptance/runtime adapter research. These are design inputs, not an assertion of current upstream documentation or live integration status. No new internet calls were required for this repository planning task.

Observed source: Prisma has User/FmSettings/Task/TaskEvent/StoredArtifact, no harness tables. shared SandboxConfig is one template; SandboxManager consumes Claude parser and creates guest with FM_API_KEY immediately. execute-task owns persisted event completion; task route resolves current FM settings before create. Prototype app.js stores A/B/C separately in localStorage and contains seeded readiness; none may become production evidence. Architecture vision/degradations absent.

Before each non-Claude adapter, coder inspects pinned feasibility sources/template assets and root verifies installed runtime/image identity; unknown compatibility remains unknown. External web capability is separately designed; Cloud.ru FM built-in search probing is closed by owner direction. Owner model remains MiniMaxAI/MiniMax-M2.5.

Later root evidence now available: docs/evidence/runtime-minimax25-native-probe.json and runtime-image-inventory-20261012.json. Root reports all four native M2.5 CLIs exit 0, exact fixture artifact and cleanup 404; Hermes source version remains unknown, CLI context environment 196608 observed. These are native/template facts for S4 planning, not application integration acceptance. Root also observed existing Claude parser misses normal user.message.content[].tool_result: adapter tests must assert actual native tool-result/error normalization.
