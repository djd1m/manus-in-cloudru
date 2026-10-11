Feature: Sandbox Lifecycle Management

  Background:
    Given E2B API key is configured
    And Anthropic API key is configured
    And sandbox template "manusru-agent" exists

  Scenario: Create sandbox and execute task
    Given a task with text "Собери информацию о рынке AI"
    And user has Pro plan (30 min timeout)
    When SandboxManager.createAndExecute() is called
    Then E2B sandbox is created from "manusru-agent" template
    And CLAUDE.md is written to /workspace/
    And Sandbox Agent SDK starts on port 3000
    And Claude Code session is created
    And events stream as async iterable
    And sandbox is destroyed after completion

  Scenario: Inject user files into sandbox
    Given a task with uploaded file "data.csv" (1MB)
    When sandbox is configured
    Then file is written to /workspace/data.csv
    And file path is included in Claude Code prompt

  Scenario: Stream normalized events
    Given a running Claude Code session
    When agent sends "assistant_message" event
    Then normalized event type is "agent_message"
    When agent sends "tool_use" event
    Then normalized event type is "tool_call"
    When agent sends "session_end" event
    Then normalized event type is "task_complete"

  Scenario: Collect artifacts after task
    Given Claude Code saved files to /artifacts/
      | file | size |
      | report.md | 5KB |
      | data.csv | 2KB |
    When artifact collection runs
    Then 2 artifacts are returned with content and metadata

  Scenario: Sandbox cleanup on error
    Given sandbox is created
    When Claude Code session throws an error
    Then sandbox is destroyed (no leak)
    And error event is yielded

  Scenario: Sandbox timeout
    Given user has Starter plan (20 min timeout)
    And task runs for 20 minutes
    Then sandbox is destroyed by E2B timeout
    And partial results are collected if available

  Scenario: Generate CLAUDE.md for research template
    Given task uses "research" template
    And user has Pro plan (5 parallel agents)
    When CLAUDE.md is generated
    Then it contains research strategy instructions
    And max parallel agents is 5
    And timeout is 30 minutes
    And output directory is /artifacts/

  Scenario: Interrupt running task
    Given a running Claude Code session
    When interrupt() is called
    Then Sandbox Agent SDK receives interrupt signal
    And partial results are collected
    And sandbox is destroyed

  Scenario: Handle Sandbox Agent SDK startup failure
    Given sandbox is created
    When Sandbox Agent SDK fails to start within 5 seconds
    Then SandboxError is thrown with code "AGENT_SDK_TIMEOUT"
    And sandbox is destroyed
