# Feature Spec: E2B Template

## Overview
Custom E2B sandbox template that pre-installs Claude Code, Sandbox Agent SDK, MCP servers, subagent configurations, and all necessary tools for autonomous task execution.

## User Story
**As a** platform backend **I want** a pre-built E2B template **So that** sandboxes boot fast (<500ms) with everything Claude Code needs pre-installed.

## Acceptance Criteria
1. Template builds successfully via `e2b template build`
2. Sandbox boots from template in <500ms
3. Claude Code CLI is installed and executable
4. Sandbox Agent SDK starts on port 3000
5. All 5 subagent definitions are present in `.claude/agents/`
6. MCP config (`.mcp.json`) is present with browser-use
7. Python 3.12 + data science libraries are installed
8. Node.js 24 + Playwright + Chromium are available
9. `/workspace/` and `/artifacts/` directories exist
10. LibreOffice is available for document conversion

## Components

### e2b.toml
E2B template configuration (template ID, CPU, RAM).

### e2b.Dockerfile
Dockerfile extending E2B base image with all dependencies.

### setup.sh
Post-boot script: starts Sandbox Agent SDK, creates directories.

### .claude/agents/
Pre-configured subagent definitions for Claude Code Task tool:
- `researcher.md` — parallel web research
- `coder.md` — code generation and testing
- `browser-agent.md` — browser automation via MCP
- `reviewer.md` — quality verification
- `writer.md` — document generation

### .claude/commands/
Custom slash commands for Claude Code:
- `research.md` — `/research` command
- `browse.md` — `/browse` command
- `build.md` — `/build` command

### .mcp.json
MCP server configuration for browser-use.

## Dependencies
- E2B SDK account and API key
- Anthropic API key (injected at runtime via env vars)
- browser-use API key (injected at runtime via env vars)

## Out of Scope
- Platform code (packages/sandbox/) — separate feature
- Runtime CLAUDE.md generation — handled by sandbox lifecycle manager
- E2B self-hosted setup — Phase 3
