# Claude CLI 2.1.47: --verbose required for stream-json + -p

**Date:** 2026-02-19
**Tags:** #claude-code #e2b #sandbox #pty #socat #breaking-change

---

## Symptoms

After replacing the sandbox-server HTTP bridge with direct E2B SDK streaming (`sandbox.commands.run` with `onStdout` callbacks), Claude CLI produced zero output:

- `socat 'EXEC:/tmp/run-claude.sh,pty,ctty,setsid,stderr' STDOUT` exited with code 1 after ~10 seconds
- No `onStdout` or `onStderr` callbacks fired
- Without socat, `claude --output-format stream-json -p "..."` hung indefinitely (PTY issue)

## Diagnostic

Three-stage socat diagnostic approach to isolate the failure:

```typescript
// Stage 1: socat + echo → "hello-from-pty" ✅
"socat 'EXEC:echo hello-from-pty,pty,ctty,setsid,stderr' STDOUT"

// Stage 2: socat + claude --version → "2.1.47 (Claude Code)" ✅
"socat 'EXEC:claude --version,pty,ctty,setsid,stderr' STDOUT"

// Stage 3: socat + full command → ERROR ❌
"timeout 15 socat 'EXEC:/tmp/run-claude.sh,pty,ctty,setsid,stderr' STDOUT 2>&1"
// stdout: "Error: When using --print, --output-format=stream-json requires --verbose\r\n"
```

Key insight: the error message was only visible when `2>&1` was added to socat, because PTY stderr was being swallowed by E2B's command runner.

## Root Cause

Claude CLI v2.1.47 introduced a breaking change: when using `-p` (print/non-interactive mode), `--output-format stream-json` now **requires** the `--verbose` flag. Without it, the CLI exits immediately with status 1.

This was not required in earlier versions of Claude CLI.

## Solution

Add `--verbose` to the CLI arguments:

```bash
# Before (broken)
claude --output-format stream-json --dangerously-skip-permissions --max-turns 200 -p "$PROMPT"

# After (working)
claude --output-format stream-json --verbose --dangerously-skip-permissions --max-turns 200 -p "$PROMPT"
```

Full working socat + PTY wrapper:

```bash
#!/bin/bash
# /tmp/run-claude.sh
export HOME=/home/user
export TERM=dumb
export CI=1
PROMPT=$(cat /tmp/prompt.txt)
exec claude --output-format stream-json --verbose --dangerously-skip-permissions --max-turns 200 -p "$PROMPT"
```

```bash
socat 'EXEC:/tmp/run-claude.sh,pty,ctty,setsid,stderr' STDOUT
```

## Prevention

1. **Pin Claude CLI version** in E2B template Dockerfile (`npm install -g @anthropic-ai/claude-code@2.1.47`)
2. When upgrading CLI version, test: `claude --output-format stream-json --verbose -p "say hello"` inside E2B sandbox before deploying
3. Always capture socat stderr with `2>&1` during debugging — PTY errors are invisible otherwise
4. Use staged diagnostics (echo → version → full command) to isolate socat vs CLI issues
