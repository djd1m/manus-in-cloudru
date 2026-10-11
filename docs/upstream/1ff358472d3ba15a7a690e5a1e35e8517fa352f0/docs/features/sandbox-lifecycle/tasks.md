# Tasks: Sandbox Lifecycle

## Implementation Tasks

### T1: Setup packages/sandbox and packages/shared
- [x] Initialize package.json, tsconfig.json for both packages
- [x] Install dependencies: e2b, eventsource-parser, pino, zod
- [x] Configure build scripts

### T2: Shared types (packages/shared)
- [x] SandboxConfig, TaskInput, UserPlan types
- [x] SandboxEvent union type (all event variants)
- [x] Artifact type
- [x] RawAgentEvent type
- [x] TaskStatus enum
- [x] Zod schemas for runtime validation

### T3: SandboxAgentClient
- ~~HTTP client for Sandbox Agent SDK~~ → **N/A:** заменён на direct Claude CLI exec через socat PTY wrapper (см. sandbox-agent-bridge plan)

### T4: EventNormalizer
- [x] Raw event → normalized event mapping
- [x] Handle all event types from Sandbox Agent SDK
- [x] Truncate large outputs (>10KB)
- [x] Graceful handling of unknown events

### T5: ClaudeMdGenerator
- [x] Generate CLAUDE.md from task input + template + plan
- [x] Template-specific prompt wrapping (5 templates + generic fallback)
- [x] Plan-specific constraints (parallel limit, timeout)

### T6: ArtifactCollector
- [x] List files in /artifacts/
- [x] Read file contents as buffers
- [x] Return metadata (path, size, content)

### T7: SandboxManager (orchestrator)
- [x] create → configure → execute → stream → collect → destroy
- [x] Cleanup guarantee (finally block)
- [x] Timeout handling
- [x] Error wrapping with SandboxError
- [x] Direct Claude CLI execution via socat PTY wrapper (replaces Agent SDK approach)

### T8: Unit tests
- ~~Mock E2B SDK~~ → N/A
- ~~Test SandboxAgentClient with mock HTTP~~ → N/A
- [x] Test EventNormalizer with all event types
- [x] Test ClaudeMdGenerator output
- [x] Test ArtifactCollector (11 test cases)
- [x] Test SandboxManager full flow (115 test cases)

## Parallelism
- T2, T4, T5, T6 are independent → parallel
- T7 depends on T4-T6
- T8 parallel with T7 (test as you build)
