These unmodified test fixtures come from NousResearch/hermes-agent commit
`818c13be1dc4fd28987e1e881a9408224afd4535` (MIT; see LICENSE).

- `hermes_cli/mcp_startup.py`: Git blob `b1cbbb39f09b3f668192de17473efd18117db78a`
- `tools/mcp_tool_discovery.py`: Git blob `84c6c0c6729fe69ec9c488c793226f5cc1730c7f`

The test extracts and executes the original function AST nodes so unrelated Hermes
imports and a live MCP connection are unnecessary. The production filter and
discovery functions themselves are not rewritten or mocked.
