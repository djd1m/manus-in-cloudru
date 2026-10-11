# BDD scenarios for the ManusRU E2B sandbox template.
#
# Template:  manusru-claude-agent  (ID: 70gct1blav73hlq5qqqi)
# Resources: 2 vCPU, 4 096 MB RAM  (Firecracker microVM)
# Base image: node:24-bookworm
#
# Execution context:
#   - "build environment"  → the CI runner that calls `e2b template build`
#   - "running sandbox"    → a live E2B sandbox created from the built template
#   - "sandbox-server"     → the HTTP bridge at http://localhost:3000 inside the sandbox

# ────────────────────────────────────────────────────────────────────────────
Feature: E2B Template Build
# Verifies that the Dockerfile compiles to a valid E2B template artifact
# and that every layer required for runtime is baked in correctly.
# ────────────────────────────────────────────────────────────────────────────

  Scenario: Dockerfile builds successfully
    Given the file "e2b-template/e2b.Dockerfile" is present in the repository
    And the E2B CLI is authenticated with a valid API key
    When I run "e2b template build" inside the "e2b-template/" directory
    Then the build exits with code 0
    And the template is registered with name "manusru-claude-agent"
    And the template is registered with ID "70gct1blav73hlq5qqqi"

  Scenario: All required system packages are installed
    Given the template has been built successfully
    When I inspect the Dockerfile layers for "apt-get install"
    Then the following packages are declared:
      | package              |
      | python3-full         |
      | python3-pip          |
      | chromium             |
      | curl                 |
      | wget                 |
      | git                  |
      | jq                   |
      | unzip                |
      | socat                |
      | libreoffice-calc     |
      | libreoffice-writer   |
      | fonts-liberation     |
      | fonts-noto           |

  Scenario: Claude Code CLI is installed at the global npm path
    Given the template has been built successfully
    When I inspect the Dockerfile layers for "npm install -g"
    Then "@anthropic-ai/claude-code" is listed as a globally installed package

  Scenario: Playwright Chromium browser is installed
    Given the template has been built successfully
    When I inspect the Dockerfile layers for "playwright install"
    Then "chromium" is installed via Playwright with its system dependencies

  Scenario: Python data science stack is declared in Dockerfile
    Given the template has been built successfully
    When I inspect the Dockerfile pip3 install layer
    Then the following Python packages are declared:
      | package        |
      | pandas         |
      | numpy          |
      | matplotlib     |
      | seaborn        |
      | requests       |
      | beautifulsoup4 |
      | lxml           |
      | openpyxl       |
      | python-docx    |
      | pdfplumber     |
      | tabulate       |
      | jinja2         |

  Scenario: sandbox-server is copied and its dependencies installed
    Given the template has been built successfully
    When I inspect the Dockerfile COPY and RUN layers for sandbox-server
    Then "sandbox-server/" is copied to "/opt/sandbox-server/"
    And "npm install --production" is run inside "/opt/sandbox-server/"

  Scenario: Claude onboarding config is pre-baked into the image
    Given the template has been built successfully
    When I inspect the Dockerfile RUN layer that writes ".claude.json"
    Then "/home/user/.claude.json" contains '{"hasCompletedOnboarding":true,"hasAcknowledgedTos":true}'


# ────────────────────────────────────────────────────────────────────────────
Feature: Sandbox Boot
# Verifies runtime state immediately after E2B creates a new microVM
# from the manusru-claude-agent template.
# ────────────────────────────────────────────────────────────────────────────

  Background:
    Given the template "manusru-claude-agent" has been built and published
    And a fresh sandbox has been created from "manusru-claude-agent"

  Scenario: Sandbox starts within the accepted latency budget
    When the E2B SDK call "Sandbox.create('manusru-claude-agent')" is awaited
    Then the sandbox transitions to status "running" within 30 seconds

  Scenario: sandbox-server responds to health check
    Given the sandbox-server process is running on port 3000 inside the sandbox
    When I send "GET /health" to the sandbox-server
    Then the HTTP response status is 200
    And the response body is '{"status":"ok"}'

  Scenario: Working directory /workspace exists and is writable by user
    When I execute "test -d /workspace && touch /workspace/.probe && rm /workspace/.probe" in the sandbox
    Then the command exits with code 0

  Scenario: Artifact directory /artifacts exists and is writable by user
    When I execute "test -d /artifacts && touch /artifacts/.probe && rm /artifacts/.probe" in the sandbox
    Then the command exits with code 0

  Scenario: Default working directory is /workspace
    When I execute "pwd" in the sandbox without specifying a cwd
    Then the output is "/workspace"

  Scenario: Claude onboarding config is present at runtime
    When I execute "cat /home/user/.claude.json" in the sandbox
    Then the output contains '"hasCompletedOnboarding":true'
    And the output contains '"hasAcknowledgedTos":true'

  Scenario: setup.sh verification script runs without errors
    When I execute "/home/user/setup.sh" in the sandbox
    Then the command exits with code 0
    And the output contains "=== ManusRU Sandbox Verification ==="
    And the output contains "=== Verification Complete ==="
    And the output does not contain "NOT FOUND"


# ────────────────────────────────────────────────────────────────────────────
Feature: Tool Availability
# Verifies that every runtime tool invoked by Claude Code or sandbox-server
# is actually present and functional inside the sandbox.
# ────────────────────────────────────────────────────────────────────────────

  Background:
    Given a running sandbox created from "manusru-claude-agent"

  Scenario: Python3 is available and importable
    When I execute "python3 --version" in the sandbox
    Then the command exits with code 0
    And the output matches "Python 3\.[0-9]+"

  Scenario: Python3 data science libraries are importable
    When I execute "python3 -c 'import pandas, numpy, matplotlib, seaborn'" in the sandbox
    Then the command exits with code 0

  Scenario: Python3 web scraping libraries are importable
    When I execute "python3 -c 'import requests, bs4, lxml'" in the sandbox
    Then the command exits with code 0

  Scenario: Python3 document processing libraries are importable
    When I execute "python3 -c 'import openpyxl, docx, pdfplumber, tabulate, jinja2'" in the sandbox
    Then the command exits with code 0

  Scenario: Node.js 24 is available
    When I execute "node --version" in the sandbox
    Then the command exits with code 0
    And the output starts with "v24."

  Scenario: Claude Code CLI is available and executable
    When I execute "claude --version" in the sandbox
    Then the command exits with code 0
    And the output contains a semantic version number matching "[0-9]+\.[0-9]+\.[0-9]+"

  Scenario: Chromium system binary is available
    When I execute "chromium --version" in the sandbox
    Then the command exits with code 0
    And the output contains "Chromium"

  Scenario: Playwright-managed Chromium is available
    When I execute "npx playwright --version" in the sandbox
    Then the command exits with code 0

  Scenario: socat is available for PTY wrapping
    When I execute "socat --version" in the sandbox
    Then the command exits with code 0

  Scenario: LibreOffice Calc is available for spreadsheet processing
    When I execute "libreoffice --version" in the sandbox
    Then the command exits with code 0
    And the output contains "LibreOffice"

  Scenario: git is available for version control operations
    When I execute "git --version" in the sandbox
    Then the command exits with code 0

  Scenario: jq is available for JSON processing
    When I execute "jq --version" in the sandbox
    Then the command exits with code 0

  Scenario: curl and wget are available for HTTP operations
    When I execute "curl --version" in the sandbox
    Then the command exits with code 0
    When I execute "wget --version" in the sandbox
    Then the command exits with code 0

  Scenario: sandbox-server entry point file is present
    When I execute "test -f /opt/sandbox-server/server.mjs" in the sandbox
    Then the command exits with code 0

  Scenario: sandbox-server node_modules are installed
    When I execute "test -d /opt/sandbox-server/node_modules" in the sandbox
    Then the command exits with code 0


# ────────────────────────────────────────────────────────────────────────────
Feature: Agent Configuration
# Verifies that all Claude Code subagent definitions, slash commands, and
# the MCP configuration are present and correctly structured inside the sandbox.
# ────────────────────────────────────────────────────────────────────────────

  Background:
    Given a running sandbox created from "manusru-claude-agent"

  Scenario: All five subagent definitions are present
    When I list files at "/home/user/.claude/agents/" in the sandbox
    Then the following files exist:
      | filename           |
      | browser-agent.md   |
      | coder.md           |
      | researcher.md      |
      | reviewer.md        |
      | writer.md          |

  Scenario: browser-agent subagent declares the mcp__browser-use tool
    When I read "/home/user/.claude/agents/browser-agent.md" in the sandbox
    Then the frontmatter field "name" is "browser-agent"
    And the frontmatter "tools" list includes "mcp__browser-use"
    And the file contains instructions to save screenshots to "/artifacts/screenshots/"

  Scenario: coder subagent declares code execution tools
    When I read "/home/user/.claude/agents/coder.md" in the sandbox
    Then the frontmatter field "name" is "coder"
    And the frontmatter "tools" list includes "Bash"
    And the frontmatter "tools" list includes "Write"

  Scenario: researcher subagent declares parallel Task usage
    When I read "/home/user/.claude/agents/researcher.md" in the sandbox
    Then the frontmatter field "name" is "researcher"
    And the file contains instructions to save findings to "/workspace/research/"

  Scenario: All three slash commands are present
    When I list files at "/home/user/.claude/commands/" in the sandbox
    Then the following files exist:
      | filename     |
      | browse.md    |
      | build.md     |
      | research.md  |

  Scenario: /build command instructs saving output to /artifacts
    When I read "/home/user/.claude/commands/build.md" in the sandbox
    Then the file contains "/artifacts/"
    And the file references "python3 -m http.server 8080"

  Scenario: MCP config file is present at the expected path
    When I execute "test -f /home/user/.mcp.json" in the sandbox
    Then the command exits with code 0

  Scenario: MCP config declares the browser-use server
    When I read "/home/user/.mcp.json" in the sandbox
    Then the JSON contains a key path "mcpServers.browser-use"
    And the "command" field is "npx"
    And the "args" array contains "mcp-remote"
    And the "args" array contains "https://api.browser-use.com/mcp"
    And the "args" array contains "--header"

  Scenario: MCP config uses environment variable for the browser-use API key
    When I read "/home/user/.mcp.json" in the sandbox
    Then the header value references "${BROWSER_USE_KEY}" and not a hard-coded secret

  Scenario: Claude Code respects CLAUDE.md placed in /workspace
    Given a file "/workspace/CLAUDE.md" contains "CUSTOM_RULE: do not use var"
    When Claude Code is invoked in /workspace with "--print 'What rules apply?'"
    Then the Claude response includes "CUSTOM_RULE"

  Scenario: .claude directory is owned by user "user"
    When I execute "stat -c '%U' /home/user/.claude" in the sandbox
    Then the output is "user"

  Scenario: .mcp.json is owned by user "user"
    When I execute "stat -c '%U' /home/user/.mcp.json" in the sandbox
    Then the output is "user"

  Scenario: .claude.json is owned by user "user"
    When I execute "stat -c '%U' /home/user/.claude.json" in the sandbox
    Then the output is "user"


# ────────────────────────────────────────────────────────────────────────────
Feature: Sandbox Server API
# Verifies the HTTP bridge (sandbox-server/server.mjs) that wraps Claude Code
# CLI and exposes the session-based REST + SSE API used by the platform.
# All requests target http://localhost:3000 inside the sandbox.
# ────────────────────────────────────────────────────────────────────────────

  Background:
    Given a running sandbox created from "manusru-claude-agent"
    And the sandbox-server is running on port 3000 inside the sandbox
    And the ANTHROPIC_API_KEY environment variable is set in the sandbox

  Scenario: Health endpoint returns ok
    When I send "GET /health" to the sandbox-server
    Then the HTTP response status is 200
    And the "Content-Type" header is "application/json"
    And the response body JSON has field "status" equal to "ok"

  Scenario: POST /sessions creates a new Claude session and returns an ID
    When I send "POST /sessions" with body '{"prompt":"echo hello","cwd":"/workspace"}'
    Then the HTTP response status is 201
    And the response body JSON has a field "id" matching a UUID v4 pattern
    And the session ID is stored in the server's session registry

  Scenario: POST /sessions without a prompt still creates a session
    When I send "POST /sessions" with body '{}'
    Then the HTTP response status is 201
    And the response body JSON has a field "id"

  Scenario: POST /sessions defaults cwd to /workspace when not specified
    When I send "POST /sessions" with body '{"prompt":"pwd"}'
    Then the HTTP response status is 201
    And the spawned Claude process has working directory "/workspace"

  Scenario: GET /sessions/:id/events returns SSE stream with correct headers
    Given a session has been created via "POST /sessions"
    When I send "GET /sessions/:id/events" for that session
    Then the HTTP response status is 200
    And the "Content-Type" header is "text/event-stream"
    And the "Cache-Control" header is "no-cache"
    And the "Connection" header is "keep-alive"
    And the response begins with the SSE comment ":ok"

  Scenario: GET /sessions/:id/events streams assistant_message events
    Given a session has been created with prompt "Print the word HELLO"
    When I subscribe to "GET /sessions/:id/events" for that session
    Then within 30 seconds I receive at least one SSE event with "type":"assistant_message"
    And at least one event's "content" field contains "HELLO"

  Scenario: GET /sessions/:id/events sends session_end event after Claude finishes
    Given a session has been created with a short prompt
    When I subscribe to "GET /sessions/:id/events" for that session
    Then within 60 seconds I receive an SSE event with "type":"session_end"
    And the SSE connection is closed by the server

  Scenario: SSE keepalive comments are sent every 5 seconds
    Given a session has been created and is still active
    When I subscribe to "GET /sessions/:id/events" and wait 10 seconds
    Then I receive at least one SSE comment line starting with ":keepalive"

  Scenario: GET /sessions/:id/poll returns buffered events
    Given a session has been created with prompt "Print the word HELLO"
    And the session has produced at least one event
    When I send "GET /sessions/:id/poll?after=-1" for that session
    Then the HTTP response status is 200
    And the response body JSON has a "events" array with at least one item
    And each event object has a "seq" field that is a non-negative integer
    And the response body JSON has a "done" boolean field

  Scenario: GET /sessions/:id/poll with after=N returns only newer events
    Given a session has produced 5 events with seq values 0 through 4
    When I send "GET /sessions/:id/poll?after=2" for that session
    Then the response "events" array contains only events with seq greater than 2

  Scenario: GET /sessions/:id/poll returns empty events array when all are consumed
    Given all session events have seq <= 4
    When I send "GET /sessions/:id/poll?after=4" for that session
    Then the response "events" array is empty

  Scenario: POST /sessions/:id/messages sends a follow-up message to stdin
    Given a session has been created without an initial prompt
    When I send "POST /sessions/:id/messages" with body '{"message":"What is 2+2?"}'
    Then the HTTP response status is 200
    And the response body JSON has field "ok" equal to true

  Scenario: POST /sessions/:id/messages returns 400 when message field is missing
    Given a session has been created
    When I send "POST /sessions/:id/messages" with body '{}'
    Then the HTTP response status is 400
    And the response body JSON has field "error" containing "Missing"

  Scenario: POST /sessions/:id/interrupt sends SIGINT to the Claude process
    Given a session has been created with a long-running prompt
    When I send "POST /sessions/:id/interrupt" for that session
    Then the HTTP response status is 200
    And the response body JSON has field "ok" equal to true
    And the Claude process receives SIGINT

  Scenario: All session endpoints return 404 for an unknown session ID
    When I send "GET /sessions/00000000-0000-0000-0000-000000000000/events"
    Then the HTTP response status is 404
    And the response body JSON has field "error" equal to "Session not found"
    When I send "POST /sessions/00000000-0000-0000-0000-000000000000/messages" with body '{"message":"x"}'
    Then the HTTP response status is 404
    When I send "POST /sessions/00000000-0000-0000-0000-000000000000/interrupt"
    Then the HTTP response status is 404
    When I send "GET /sessions/00000000-0000-0000-0000-000000000000/poll?after=-1"
    Then the HTTP response status is 404

  Scenario: POST /sessions/:id/messages returns 410 after session has ended
    Given a session has been created and has reached "done" state
    When I send "POST /sessions/:id/messages" with body '{"message":"hello"}'
    Then the HTTP response status is 410
    And the response body JSON has field "error" equal to "Session has ended"

  Scenario: POST /sessions/:id/interrupt returns 410 after session has ended
    Given a session has been created and has reached "done" state
    When I send "POST /sessions/:id/interrupt"
    Then the HTTP response status is 410
    And the response body JSON has field "error" equal to "Session has ended"

  Scenario: Unmatched routes return 404
    When I send "GET /unknown-path" to the sandbox-server
    Then the HTTP response status is 404
    And the response body JSON has field "error" equal to "Not found"

  Scenario: Events are appended to the fallback file /tmp/sandbox-events.jsonl
    Given a session has been created and has produced at least one event
    When I execute "cat /tmp/sandbox-events.jsonl" in the sandbox
    Then each line is a valid JSON object
    And each line's JSON object has a "seq" field

  Scenario: Claude Code CLI is spawned with required flags
    Given a session is created with prompt "Say hi"
    When the sandbox-server spawns the socat/Claude process
    Then the Claude command includes "--output-format stream-json"
    And the Claude command includes "--dangerously-skip-permissions"
    And the Claude command includes "--max-turns 200"
    And the Claude command includes "--verbose"
    And the process is wrapped with "socat EXEC:...,pty,ctty,setsid,stderr STDOUT"

  Scenario: Claude Code stream-json "assistant" event is mapped to assistant_message
    Given the Claude CLI emits '{"type":"assistant","message":{"content":[{"type":"text","text":"Hello"}]}}'
    When sandbox-server parses that line
    Then it broadcasts '{"type":"assistant_message","content":"Hello"}' to SSE clients

  Scenario: Claude Code stream-json "result" event is mapped to session_end
    Given the Claude CLI emits '{"type":"result","subtype":"success","result":"Done"}'
    When sandbox-server parses that line
    Then it broadcasts an event with "type":"session_end" and "subtype":"success"

  Scenario: Claude Code stream-json "error" event is mapped to error
    Given the Claude CLI emits '{"type":"error","error":"Rate limited","code":"RATE_LIMIT"}'
    When sandbox-server parses that line
    Then it broadcasts '{"type":"error","error":"Rate limited","code":"RATE_LIMIT"}' to SSE clients

  Scenario: Non-JSON stdout lines from Claude CLI are silently discarded
    Given the Claude CLI emits a line that does not start with "{"
    When sandbox-server processes that line
    Then no SSE event is broadcast for that line

  Scenario: ANSI escape codes in Claude CLI output are stripped before JSON parsing
    Given the Claude CLI emits a line with ANSI color codes prepended to a JSON object
    When sandbox-server processes that line
    Then the ANSI codes are stripped
    And the remaining JSON is parsed and broadcast correctly

  Scenario: Server stays alive after an uncaught exception in a request handler
    Given the sandbox-server is running
    When an uncaught exception is thrown internally
    Then the server continues to respond to "GET /health" requests
    And subsequent "POST /sessions" requests succeed
