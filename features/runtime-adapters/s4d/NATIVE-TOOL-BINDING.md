# Hermes native tool binding — cached source facts

Read-only local extraction, 2026-10-15. No network, tool execution inside Hermes, provider calls or credentials. Expected pinned source is `818c13be1dc4fd28987e1e881a9408224afd4535` (`/tmp/s4d-hermes-tree.json:2`, existing PINNED-SOURCE-NOTES). Cached source is not freshly verified guest source/release attestation. Actual historical CLI provenance remains `Hermes Agent vunknown (2026.9.24)`.

| Binding | Verified value | Local source |
| --- | --- | --- |
| shellTools | `["terminal"]` | `/tmp/s4d-tools_terminal_tool.py:1506–1515` |
| shellCommandKey | `command` (required string) | Same, line1557; dispatch line1625 |
| terminal cwd argument | `workdir` (optional absolute path string); not `cwd` | Same, lines1526–1529 and1630 |
| terminal env argument | **None advertised or dispatched.** Do not invent `env`/`environment` arguments. Shell exports/assignments/unset inside `command` are command text, not separate tool fields. | Same, complete schema1506–1559; handler1624–1635 |
| readTools | `["read_file"]` name confirmed | `/tmp/s4d-model_tools.py:186`; `/tmp/s4d-toolsets.py:125` |
| readPathKeys | **UNVERIFIED; leave null.** Cached file-tool implementation/schema was not found. Retained Hermes native receipts inspected do not demonstrate a read_file input. Do not use OpenCode `filePath` by analogy. | Cache inventory and retained receipt below |
| skillTools | `["skill_view"]` | `/tmp/s4d-tools_skills_tool.py:672–689` |
| skillNameKeys | `["name"]` (required string) | Same, lines678–687 |
| skill linked-file argument | `file_path` (optional string relative within selected skill, e.g. `references/api.md`) | Same, lines682–684; function550–555; handler710 |

Safe partial binding for the existing template:

```json
{
  "shellTools": ["terminal"],
  "shellCommandKey": "command",
  "readTools": ["read_file"],
  "readPathKeys": null,
  "skillTools": ["skill_view"],
  "skillNameKeys": ["name"]
}
```

This is deliberately incomplete: `toolSchemaReviewed` must not become true for a driver requiring read-file path matching until that schema is verified. `file_path` above belongs to **skill_view**, not a verified read_file binding.

Native and normalized event fields:

- Native emitter `/tmp/s4d-hermes_cli_stream_json.py:59–80`: tool start is `{type:"tool_use", name, input}`; `input` is included only for dictionary args. Actual `tool_call_id` is emitted only when supplied. Completion is `{type:"tool_result", name, output, duration_ms, is_error}`, optionally `tool_call_id`. `output` is a string, commonly an encoded JSON object; source truncates it after 5000 characters with `...`, so decoding can fail legitimately. Duration's internal name fallback is not an ID or correlation guarantee.
- Product parser at exact `2ceedf059cab09156962e959cee8807183fa74ac`, `packages/sandbox/src/hermes-event-parser.ts:19–32`: normalized call is `type:"tool_call"`, `data:{id,tool,input,unpaired}`. **Normalized input is a JSON string** for native dictionary args, bounded to 10000 JS characters; the driver must parse `data.input` before inspecting `command`, `workdir`, `name` or `file_path`. Missing input normalizes to string `"null"`, not an empty argument map.
- Normalized result is `type:"tool_result"`, `data:{toolUseId,tool,output,exitCode,toolError,unpaired}`. `output` remains the bounded native output string, not automatically unwrapped terminal stdout. The parser derives exitCode/toolError from bounded decodable nested JSON plus native is_error. Parse nested output only when valid; a truncated/missing field is not affirmative evidence.
- Supplied nonempty string IDs up to256 characters survive as `id`/`toolUseId`; otherwise null with `unpaired:true`. Never join calls/results by tool name, timing, adjacency or order.

Retained native evidence: `/Users/dpzhechkov/Documents/2026 AI DEV/e2b-cloudru-feasibility/evidence/agent-runtimes/live-hermes.json:80,84` contains actual `skill_view` input `{name:...}` and `terminal` input `{command:...}`, string-encoded JSON tool outputs, and absent tool_call_id. Terminal output includes `output`, `exit_code`, `error`; a recovered exit17 precedes later success. Skill output includes `content`, `path`, `skill_dir`, `_source_path` and linked-file metadata (source result construction also at `/tmp/s4d-tools_skills_tool.py:635–643`). These historical receipts corroborate shapes, not current app acceptance, saved-model identity, workdir/environment correctness or read_file path naming.

Material observability: a shell call's absent workdir/env fields do not prove effective cwd/env; require the precommitted content-dependent wrapper/artifact checks. A skill name or source path alone does not prove reference consumption. Preserve actual call arguments and reference-dependent output evidence without inventing pair IDs. No assertion that every support skill was consumed follows from staging/discovery alone.

## Root pinned-source completion

The missing read binding is now verified against the [exact primary file](https://raw.githubusercontent.com/NousResearch/hermes-agent/818c13be1dc4fd28987e1e881a9408224afd4535/tools/file_tools.py), not another runtime: `READ_FILE_SCHEMA` at native lines1051–1071 names `read_file` and requires string `path`. Handler lines1202–1204 forwards `args.get("path", "")`; line1281 registers that schema and handler in toolset `file`. Therefore the completed binding is `readTools:["read_file"]`, `readPathKeys:["path"]`. The earlier table records the cache-only limitation at extraction time; this addendum supersedes only that unverified path-field status.

Root tried the `use-tinyfish` CLI fetch first. It produced no result before the bounded lookup was abandoned; the owned CLI process was stopped after a read-only primary-source web fallback returned the pinned schema. No claim of a TinyFish server error, upstream cancellation, refund or product-account quota change is made. This is host-side source lookup, separate from Hermes/E2B/FM acceptance and product TinyFish receipts. Expected source818c13 remains build-input evidence, not fresh guest attestation.
