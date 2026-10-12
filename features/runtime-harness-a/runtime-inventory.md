# Runtime image inventory — 2026-10-12

Fresh observations from the existing private E2B endpoint, not historical PoC evidence. [Sanitized receipt](../../docs/evidence/runtime-image-inventory-20261012.json). Four sequential disposable sandboxes, no FM/user secrets injected, no allowed outbound networks; each killed and its control GET returned 404 before the next creation. No VM, firewall, build or service changes.

## Available pinned selectors

Control `GET /templates/{id}/tags` returned HTTP 200 and a matching build tag for every row. Each exact selector created successfully.

| Runtime | Selector | Fresh version output |
| --- | --- | --- |
| OpenCode | `dh2mglhusjqfaestfibe:build-b4af1996-a5ed-4efa-98a5-1989428d6433` | `1.18.35` |
| Claude Code | `vl6tbwio7zfyeksnlm7o:build-ac94a5e3-ba21-44c5-a8c5-3a7795a58eda` | `2.1.296 (Claude Code)` |
| Hermes | `1waf6l4nk5uafh51opiy:build-87bfee52-5e86-4300-ad57-00cdf45cdd36` | `Hermes Agent vunknown (2026.9.24)` |
| Codex | `l5mrgp74c7ezpkwtd1g9:build-b9f3b122-fdce-435e-b6cf-b905ac30af23` | `codex-cli 0.162.1` |

Hermes `versions.json` requests v0.21.6 / commit `818c13be1dc4fd28987e1e881a9408224afd4535`, but installed Python distribution reports `hermes-agent 0.0.0`. Matching build metadata proves selector availability, not the source version. Resolve Hermes source provenance separately before declaring version-contract acceptance.

## Launcher and profile contracts

All four installed `/opt/e2b-agent/run-agent.py` and `configure.py` hashes exactly match current [launcher](../../e2b-template/run-agent.py) and [configurator](../../e2b-template/configure.py). Thus their static contracts apply to these inspected files:

- CLI launch requires `FM_API_KEY`; keyless preparation must not invoke `run-agent` even for `--version`. Inventory ran each native executable directly.
- Runtime comes from `E2B_AGENT_RUNTIME` or `/opt/e2b-agent/runtime`; the marker matched each image.
- Managed profile is `Path.home() / .local/share/e2b-agent / runtime`. Existing profile identity includes runtime/model/base/context, **not harness revision**. S4 must account for this when materializing task selections.
- Claude sets `CLAUDE_CONFIG_DIR` and Anthropic provider env, moves FM key to `ANTHROPIC_AUTH_TOKEN`, then executes `claude` plus provided arguments.
- OpenCode writes `opencode.json` and sets `OPENCODE_CONFIG`; this alone does not establish exclusion of other discovery roots.
- Hermes writes `config.yaml`, sets `HERMES_HOME`, requires model context >= 64000. `E2B_SKILLS_DIR` is copied into `skills/` with merge semantics: stale files can survive reuse. No native plugin installer is implemented by this launcher.
- Codex writes `config.toml` and `gateway.yaml`, sets `CODEX_HOME`, starts `/opt/fm-gateway/bin/litellm` on loopback 4000, waits for authenticated liveness, then runs Codex without the FM key in its environment. Only gateway receives the FM key. Generated gateway auth is ephemeral. Launcher handles process groups and termination.

Observed command HOME and cwd were both `/home/user`, despite Docker image `WORKDIR /workspace`. `/workspace` exists. Explicitly set task cwd; do not infer SDK command cwd from Dockerfile. All inspected user config roots (`.claude`, `.codex`, `.agents/skills`, `.config/opencode`, `.hermes`, `.local/share/e2b-agent`) and `/etc/codex/skills` were absent before version probes. This narrow baseline is not selected-only discovery proof; bundled/system/ancestor roots were not exhaustively exercised.

The repository Dockerfile installs Claude only. Availability of the other three runtimes comes from the separately built pinned images above, not from that Dockerfile.

## Dependencies actually observed

All four expose `node`, `npm`, `npx`, `python3`, `git`, `rg`, `run-agent`, `dz`, `skills-feature-adr`. Only the appropriate native runtime executable was found on each image. All contain `@dzhechkov/harness-cli 0.8.48`, `@dzhechkov/skills-feature-adr 1.5.18`, and `@dzhechkov/skills-mcp 0.3.11` under `/opt/harness/node_modules`; installed packages do not prove activation or a working MCP server.

| Image | Additional inspected dependencies |
| --- | --- |
| Claude / OpenCode | No `uv` or `uvx` on command PATH; no MCP-named distribution in system Python |
| Hermes | `uv` and `uvx`; no MCP-named distribution in inspected system Python or Hermes venv |
| Codex | `uv`, no `uvx` on command PATH; gateway venv has `litellm 1.104.2`, `mcp 2.3.0`, `mcp-types 2.3.0` |

Package scan covers immediate/scoped node packages in three known roots and named Python distributions in existing interpreters; it does not establish absence of vendored or nested dependencies. MCP transport/auth/config/discovery compatibility and actual connection were not tested. Do not assume `uvx` support across images or global Python visibility of the gateway venv.

## S4 remaining acceptance

Native argument/event contracts, selected-only skill/plugin/hook/MCP discovery, model calls, task isolation, UI flows, failure cancellation, resume and artifact retrieval remain separate gates. These receipts establish current image/CLI availability and cleanup only. Preserve native config formats described in [runtime compatibility](../../docs/design/harness-import/runtime-compatibility.md); verify them against these pinned runtimes rather than converting executable capabilities to text.
