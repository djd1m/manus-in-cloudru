# Pseudocode: E2B Template

## Template Build Flow

```pseudocode
TEMPLATE manusru-agent:
  BASE: e2b/base (Ubuntu + Node.js 24)

  # System dependencies
  APT_INSTALL:
    - python3.12, python3-pip, python3-venv
    - chromium-browser
    - curl, wget, git, jq, unzip
    - libreoffice-calc, libreoffice-writer
    - fonts-liberation, fonts-noto

  # Claude Code CLI
  NPM_INSTALL_GLOBAL:
    - @anthropic-ai/claude-code@latest

  # Playwright for browser automation
  NPM_INSTALL_GLOBAL:
    - playwright@latest
  RUN: npx playwright install chromium --with-deps

  # Python data science stack
  PIP_INSTALL:
    - pandas, numpy, matplotlib, seaborn
    - requests, beautifulsoup4, lxml
    - openpyxl, python-docx, pdfplumber
    - tabulate, jinja2

  # Sandbox Agent SDK
  INSTALL: sandbox-agent binary from releases.rivet.dev

  # Claude Code configuration
  COPY: .claude/agents/*.md → /home/user/.claude/agents/
  COPY: .claude/commands/*.md → /home/user/.claude/commands/
  COPY: .mcp.json → /home/user/.mcp.json

  # Working directories
  MKDIR: /workspace, /artifacts

  BUILD_CONFIG:
    cpuCount: 2
    memoryMB: 2048
```

## Sandbox Boot Sequence

```pseudocode
FUNCTION onSandboxBoot():
  # 1. Directories ready (pre-created in template)
  ASSERT exists("/workspace")
  ASSERT exists("/artifacts")

  # 2. Start Sandbox Agent SDK (done by platform via sandbox.commands.run)
  # Platform calls: sandbox-agent server --no-token --host 0.0.0.0 --port 3000

  # 3. Platform injects:
  #    - /workspace/CLAUDE.md (task-specific)
  #    - User files to /workspace/
  #    - Environment variables (ANTHROPIC_API_KEY, etc.)

  # 4. Platform creates Claude Code session via Sandbox Agent SDK
  # 5. Platform sends task prompt
  # 6. Claude Code executes autonomously
  # 7. Results saved to /artifacts/
```

## Subagent Strategy

```pseudocode
# Claude Code uses Task tool to spawn subagents
# Each subagent is defined in .claude/agents/ with:
# - Role description
# - Available tools
# - Output format
# - Constraints

SUBAGENT researcher:
  MODEL: sonnet
  TOOLS: Bash, WebSearch, Read, Write
  OUTPUT: /workspace/research/{topic}.md
  STRATEGY: search → extract → summarize → cite sources

SUBAGENT coder:
  MODEL: sonnet
  TOOLS: Bash, Read, Write, Glob, Grep
  OUTPUT: /workspace/code/
  STRATEGY: plan → implement → test → fix → deliver

SUBAGENT browser-agent:
  MODEL: sonnet
  TOOLS: browser-use MCP, Read, Write, Bash
  OUTPUT: /workspace/browser-data/
  STRATEGY: navigate → extract → screenshot → structure data

SUBAGENT reviewer:
  MODEL: haiku
  TOOLS: Read, Grep, Glob
  OUTPUT: /workspace/review.md
  STRATEGY: check quality → verify completeness → report issues

SUBAGENT writer:
  MODEL: sonnet
  TOOLS: Read, Write, Bash
  OUTPUT: /artifacts/
  STRATEGY: outline → draft → format → export
```
