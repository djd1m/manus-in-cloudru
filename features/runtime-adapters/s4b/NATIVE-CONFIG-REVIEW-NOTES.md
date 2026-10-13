# Codex native configuration: bounded review evidence

2026-10-13. Research for returned S4b review, **not product readiness**. Local version/help and retained receipts first; OpenAI Docs and TinyFish skills used. No agent/provider execution, E2B sandbox, key access, VM operation or configuration write. TinyFish search succeeded; its page fetch stalled and was terminated, so official pages were opened through the available web tool. Only this note and a temporary documentation output file were written. Coder was not contacted; findings were sent to root.

## Pinned local facts

`/opt/homebrew/bin/codex --version` returned **0.162.1**. The installed [package identity](/opt/homebrew/lib/node_modules/@openai/codex/node_modules/@openai/codex-darwin-arm64/vendor/aarch64-apple-darwin/codex-package.json) independently records that version and Darwin arm64 target. `/opt/homebrew/bin/codex exec --help` directly establishes:

- `--profile <name>` layers **`$CODEX_HOME/<name>.config.toml`**, so a guard limited to legacy `[profiles.name]` syntax would miss this advertised profile mechanism.
- `--ignore-user-config` skips `$CODEX_HOME/config.toml`; authentication still uses CODEX_HOME. It does not advertise disabling project configuration, AGENTS or skills.
- `-c/--config` overrides configuration with dotted keys and TOML values; `--model`, `--oss`/`--local-provider`, `--sandbox` and `--cd` are additional explicit authority/discovery inputs.
- `--ignore-rules` concerns user/project execpolicy files, not all discovery. `--strict-config` rejects unknown fields, not recognized dangerous overrides. `--ephemeral` concerns session persistence. Hook-trust and sandbox-bypass flags are separate mechanisms, not needed for this review.

The retained [guest inventory](../../../docs/evidence/runtime-image-inventory-20261012.json), `runtimes[runtime=codex]`, records Linux Codex 0.162.1. Matching version strings do not prove every platform/build behavior identical. No new guest invocation was made. The installed package contains binaries/help, not a reviewed Rust source tree; binary string labels were not treated as loader-semantics proof.

## Official documentation — current, not a release-pinned source audit

**Configuration.** Documented precedence is CLI overrides, then trusted project `.codex/config.toml` layers from project root to cwd (nearest wins), then the selected profile file, then user config; lower layers include managed/system defaults. Untrusted projects skip project `.codex` configuration/hooks/rules, while user/system layers remain. Consequently an isolated CODEX_HOME is not documented as excluding project or system configuration, and selecting a profile is not documented as overriding trusted project configuration. [Config basics](https://learn.chatgpt.com/docs/config-file/config-basic#configuration-precedence).

**Instructions.** Global guidance comes from CODEX_HOME; project guidance is collected root-to-cwd with override files preferred within each directory. When no project root is found, only cwd is checked for project guidance. A recipe ending in `/workspace/sub` therefore must not assume `/workspace/AGENTS.md` is discovered without the corresponding root behavior. Fallback filenames and a byte cap affect this instruction path. This is separate from TOML/provider configuration. [AGENTS.md discovery](https://learn.chatgpt.com/docs/agent-configuration/agents-md#how-codex-discovers-guidance).

**Skills.** Documented local roots include `.agents/skills` from cwd up to Git repository root, `$HOME/.agents/skills`, `/etc/codex/skills`, and bundled system skills. Symlinked skill folders are followed. Equal skill names are not a guaranteed deduplication mechanism. Thus CODEX_HOME isolation alone is not evidence that only the selected native skill can be discovered. [Local skill discovery](https://learn.chatgpt.com/docs/build-skills#where-codex-loads-local-skills).

These fetched primary pages corroborate the approved plan's active-layer guard. They are not stamped as documentation for 0.162.1 specifically; exact version behavior outside the local help statements remains to be established from pinned source or bounded acceptance evidence.

## Implications for the actual returned diff

Check supported active project/ancestor config and selected profile **files**, not merely the managed home config. Keep selection of flags/config sources server-owned; do not mistake skip-git-check, ephemeral, ignore-rules or ignore-user-config for a universal isolation switch. Apply the existing bounded protected-field policy without inventing a new sandbox policy or rejecting all trusted native content.

For the one-selected-skill proof, identify actual cwd/project root and ensure inactive user/ancestor roots cannot supply the control skill. For a recipe-modified cwd, verify managed instruction/overlay visibility through the actual AGENTS/prompt strategy; don't infer it from a staged file's existence. Existing [native event receipts](../../../docs/evidence/runtime-native-event-shapes.json) prove command/result shapes, not configuration precedence or isolated skill discovery.

Still unverified here: exact 0.162.1 project trust/root resolution outside Git; whether any supported explicit flag excludes a specific project/profile layer while retaining intended instructions/skills; effective plugin-provided instruction/config contributions; and guest discovery under the final S4b cwd/profile. No such exclusion or native-source PASS is claimed. These are narrow returned-code/source and root acceptance checks, not reasons to perform another paid planning probe or expand the platform.
