# Tasks: E2B Template

## Implementation Tasks

### T1: Create e2b.toml
- [x] Define template ID: `manusru-agent`
- [x] Set build config: 2 CPU, 2048MB RAM
- [x] Set Dockerfile path

### T2: Create e2b.Dockerfile
- [x] Extend from E2B base image
- [x] Install system packages (python3, chromium, libreoffice, fonts)
- [x] Install Claude Code CLI globally
- [x] Install Playwright + Chromium
- [x] Install Python data science libraries
- [x] Install Sandbox Agent SDK binary → заменено на sandbox-server (Node.js HTTP bridge)
- [x] Copy .claude/ configuration
- [x] Copy .mcp.json
- [x] Create /workspace and /artifacts directories

### T3: Create setup.sh
- [x] Post-boot initialization script
- [x] Verify all tools installed
- [x] Set permissions on working directories

### T4: Create subagent definitions (.claude/agents/)
- [x] researcher.md — parallel web research agent
- [x] coder.md — code generation agent
- [x] browser-agent.md — browser automation agent
- [x] reviewer.md — quality check agent
- [x] writer.md — document generation agent

### T5: Create custom commands (.claude/commands/)
- [x] research.md — /research command template
- [x] browse.md — /browse command template
- [x] build.md — /build command template

### T6: Create MCP config (.mcp.json)
- [x] browser-use MCP server configuration
- [x] Environment variable references for API keys

### T7: Create BDD test scenarios
- [x] Template build tests (7 scenarios)
- [x] Sandbox boot tests (7 scenarios)
- [x] Tool availability tests (15 scenarios)
- [x] Subagent configuration tests (13 scenarios)
- [x] Sandbox server API tests (26 scenarios)

## Dependencies
- T2 depends on T1 (needs e2b.toml for context)
- T4, T5, T6 are independent (parallel)
- T7 after T2-T6 complete
