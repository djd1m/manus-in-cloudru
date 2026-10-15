# Bounded native metadata diagnostic

Source-only recommendation, 2026-10-15. No probe executed by this reviewer. OpenCode 1.18.35 pinned source: `53d1eabb61e21162157817bf677da0a4ad3332e3`; candidate app helper: `71bca753c9d3ab0be15220441770d7d1d2324c07`.

## Verified command and scope

```sh
/usr/local/bin/opencode models cloudru_fm --verbose --print-logs --log-level DEBUG
```

All flags are supported. [ModelsCommand](https://github.com/anomalyco/opencode/blob/53d1eabb61e21162157817bf677da0a4ad3332e3/packages/opencode/src/cli/cmd/models.ts) calls `Provider.Service` → `provider.list()` and prints model metadata. It does not call session prompt or model completion. `--verbose` exposes metadata; global `--print-logs` and `--log-level DEBUG` are defined in [CLI index](https://github.com/anomalyco/opencode/blob/53d1eabb61e21162157817bf677da0a4ad3332e3/packages/opencode/src/index.ts). Do not pass `--refresh`.

This is native startup, not a zero-network promise: the command enters instance bootstrap/config/plugin initialization before listing providers. Filtering `cloudru_fm` occurs after provider state initialization. Existing `OPENCODE_DISABLE_MODELS_FETCH=1` disables automatic model metadata fetch/refresh; `OPENCODE_DISABLE_DEFAULT_PLUGINS=1` skips default plugins, not every configured plugin or config dependency. Configured auth/account metadata paths are conditional. No evidence currently identifies any of those as the failed endpoint. Auto-update source catches lookup/upgrade failures; this review has not established that models invokes that routine.

## One proposed owned probe

Root/ops may run this command once with the exact managed profile, helper-produced nonsecret runtime environment, actual HOME/cwd, and installed binary. No FM/provider credential, run-agent wrapper, model run, or completion. Preserve app flags; do not introduce `BUN_BE_BUN`, fresh XDG roots, PURE, disable-project, or extra auto-update flags that would change the path under diagnosis. Bound duration and capture (suggest 25 seconds / 1 MiB), then normal sandbox termination and independent 404 confirmation.

Native logging writes `Global.Path.log/opencode.log`; absent XDG overrides this is `/home/user/.local/share/opencode/log/opencode.log`. `--print-logs` also emits to stderr. Read only this invocation's bounded logs. Do not export raw verbose JSON/logs or enable curl-style header tracing.

Host receipt allowlist: exit/status; provider/model IDs; `api.npm`; `limit.context` and `limit.output`; expected model present; safe error class/code/certificate category. Parse managed `provider.cloudru_fm.options.baseURL` separately into hostname and safe pathname. Verbose `model.api.url` can be empty because configured `options.baseURL` takes precedence during SDK construction; emptiness is not proof of a missing FM endpoint. Distinguish configured origin from an actually observed request origin.

For URLs found in logs, export hostname and only known public paths (such as `/api.json`, `/.well-known/opencode`, `/api/config`, `/v1/models`, `/v1/chat/completions`); omit unknown path content, query, fragment, credentials, headers, bodies, prompts, and arbitrary error text. No observed endpoint means “unknown”, not FM attribution.

## Interpretation and stop condition

The embedded Bun strict FM HEAD comparison already passed with both baseline and existing system-bundle extra CA. There is no evidence for a CA change. Metadata failure can narrow native startup; success only clears the startup/list subset, not SDK completion transport. If this probe does not localize the failure, stop. A native invalid-credential run is a separate root authorization decision, not an automatic fallback; it can still issue requests/retries and must not use a real key.

Local source cache used: `/tmp/s4c-native-models.ts`, `/tmp/s4c-native-index.ts`, `/tmp/s4c-native-effect-cmd.ts`, `/tmp/s4c-native-bootstrap.ts`, `/tmp/s4c-native-models-dev.ts`, `/tmp/s4c-1.18.35-provider.ts`, `/tmp/s4c-config-1.18.35.ts`, `/tmp/s4c-last-index.ts`, `/tmp/s4c-native-upgrade.ts`, `/tmp/s4c-native-logging.ts`, `/tmp/s4c-resolve-global.ts`.
