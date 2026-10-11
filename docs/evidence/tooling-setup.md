# Tooling setup — 2026-10-12

- `@dzhechkov/harness-cli`: 0.8.49, globally installed (`dz --version`).
- Project provider `@dzhechkov/p-replicator`: 1.13.5.
- Project provider `@dzhechkov/skills-feature-adr`: 1.5.19.
- `dz setup --target codex --preset p-replicator --memory jsonl --project /Users/dpzhechkov/Documents/cloudru-manus` completed.
- `dz init --target codex --preset feature-adr --project /Users/dpzhechkov/Documents/cloudru-manus` completed; skills emitted into `.agents/skills`.
- Native Codex registry preserved existing Copilot recall; DZ generic hooks installed and runtime veto probe verified trusted/armed. Project has not opted into blocking shell veto; probe uses a hermetic test workspace.
- Generic DZ recall requires embed daemon; jsonl project instead uses adapted Copilot lexical hook at `~/.codex/dz-hooks/cloudru-manus-recall.cjs`, scoped to the canonical root. Hook runtime `hooks/list` reports enabled/trusted; exact runtime hash persisted without bypassing trust.
- Scoped positive probe retrieved owner lesson `teach:09cb4958f7c2a48d`; foreign `/tmp` probe produced no output and exited 0. `dz teach` → `dz recall --no-semantic` verified the project store.
- Automatic teaching from raw session text is intentionally disabled, matching Copilot; reviewed lessons are explicitly taught and recalled through AGENTS policy.
- Hooks/config backups are outside repository under `~/.codex/dz-hooks`, no credentials included in repository evidence.
- Autopilot catalog queried. GitHub source admission was attempted with coder GPT-6 Sol and returned `invalid_repository_url`: corporate GitLab root HTTPS URL required. No remote task started. Active fallback uses local GPT-6 Sol coding agents and independent GPT-6 Astra planner/reviewer.
- DZ `name-check` CLI assumes its own monorepo `packages/@dzhechkov`, so reported inconclusive here. Same harness-core pure decision applied to a generic `rg` census of 76 TS/TSX sources: nine names free. Receipt `name-check-before-code.json` records scope/limit.
