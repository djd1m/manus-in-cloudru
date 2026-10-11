# Feature Spec: Sandbox Lifecycle

## Overview
TypeScript package (`packages/sandbox/`) wrapping E2B SDK and Sandbox Agent SDK to manage the full sandbox lifecycle: create → configure → execute → stream events → collect artifacts → destroy.

## User Story
**As a** platform API **I want** a sandbox lifecycle manager **So that** I can create isolated execution environments, run Claude Code tasks, stream events, and collect results through a clean abstraction.

## Acceptance Criteria
1. `SandboxManager.create()` creates E2B sandbox from `manusru-agent` template in <500ms
2. User files are injected into sandbox `/workspace/` before execution
3. Task-specific `CLAUDE.md` is generated and written to sandbox
4. Sandbox Agent SDK server starts and becomes ready within 5 seconds
5. Claude Code session is created via Sandbox Agent SDK
6. Events stream as async iterable (SSE → normalized format)
7. Event types: `agent_message`, `tool_call`, `tool_result`, `subagent_spawn`, `file_created`, `error`, `task_complete`
8. Artifacts collected from `/artifacts/` after task completion
9. Sandbox destroyed after task (or on timeout/error)
10. No sandbox leaks — always cleanup on error/timeout
11. Environment variables (API keys) injected securely at runtime
12. Configurable timeout per user plan (10-60 min)

## Components

### sandbox-manager.ts
Main orchestrator. Creates sandbox, manages lifecycle, handles cleanup.

### sandbox-agent-client.ts
HTTP/SSE client for Sandbox Agent SDK. Creates sessions, sends messages, streams events.

### event-normalizer.ts
Transforms raw Sandbox Agent SDK events into unified platform event format.

### claude-md-generator.ts
Generates task-specific CLAUDE.md content based on task input, template, and user plan.

### artifact-collector.ts
Collects files from `/artifacts/` in sandbox, returns as buffers with metadata.

### types.ts (in packages/shared)
Shared TypeScript types for sandbox config, events, task status, etc.

## Dependencies
- `e2b` — E2B SDK for sandbox management
- `eventsource-parser` — SSE parsing for Sandbox Agent SDK events
- `pino` — structured logging
- `zod` — runtime validation

## Out of Scope
- MinIO upload (handled by API layer)
- WebSocket bridge to frontend (handled by API layer)
- BullMQ job processing (handled by worker)
- Billing/quota checks (handled by API layer)
