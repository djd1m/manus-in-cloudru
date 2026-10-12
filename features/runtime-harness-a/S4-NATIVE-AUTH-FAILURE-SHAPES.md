# S4 native invalid-credential terminal evidence

2026-10-12 [sanitized receipt](../../docs/evidence/runtime-native-auth-failure-shapes.json). All four current pinned images were tested sequentially with a deliberately invalid synthetic FM credential and a tiny synthetic text request. **The real approved FM credential source was not read.** No host retry loop, actual user inputs, installation, infrastructure or application changes. Each native command was bounded80seconds; observed durations2.1/4.6/20.2/12.3seconds, all CLI exit1, all sandbox kill→GET404. Safety TTL100seconds was set; all actual sandbox lifetimes were below90seconds.

| Runtime | Observed error/terminal events | Parser consequence |
| --- | --- | --- |
| Claude | assistant has `is_api_error_message:true`; terminal `type:result`, **`subtype:success`, `is_error:true`, `api_error_status:400`**; exit1 | `subtype:success` alone is unsafe: inspect is_error and CLI exit |
| OpenCode | single `type:error`; `error.name:APIError`, `error.data.statusCode:400`, `isRetryable:false`; exit1; no step_finish | preserve terminal error even without final step event |
| Codex | thread.started, nonterminal item.error, turn.started, top-level `type:error`, then **turn.failed** with error.message; exit1 | distinguish item-level diagnostic from top-level error/turn.failed and avoid duplicated UI error messages |
| Hermes | system/init then **result exit_code1**, text, error, session_id and zero tokens; exit1; no separate tool/error frame | final result is authoritative failure envelope; error may be present only there |

Text values are replaced by descriptors, IDs pseudonymized consistently, provider bodies/headers omitted. Claude/OpenCode exposed HTTP400 for this invalid-format credential. Do not label this a verified revoked-key/401 response; Codex/Hermes did not expose a structured HTTP status in retained native fields. Native internal request/retry counts were not measured; host invoked each CLI once and all returned naturally within the bound.

Together with [successful shell/failure/recovery shapes](S4-NATIVE-EVENT-SHAPES.md), these observations supply actual native success and terminal-failure envelope examples for S4 planning. They do not establish app adapter acceptance, personal validation state handling, cancellation, MCP, all provider failure classes or Hermes concurrent tool correlation.
