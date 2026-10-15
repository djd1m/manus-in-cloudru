# Workspace handoff repair: bounded planning GO

2026-10-15; reviewed actual candidate `71bca753c9d3ab0be15220441770d7d1d2324c07` and pinned OpenCode 1.18.35 source `53d1eabb61e21162157817bf677da0a4ad3332e3`. No product edits, tests, or provider calls by this reviewer. Applies code-impl reuse and truthful-failure principles.

## Finding and repair boundary

`generateClaudeMd` hardcodes `/workspace/` while `SandboxManager` writes native AGENTS.md under `handoff.cwd` and launches there. The managed OpenCode profile allows external_directory only for `/artifacts/**`. These are concrete mismatches for a valid recipe handoff such as `/workspace/qa-opencode`.

Pinned native [ShellTool](https://github.com/anomalyco/opencode/blob/53d1eabb61e21162157817bf677da0a4ad3332e3/packages/opencode/src/tool/shell.ts) resolves workdir at lines612–614, adds cwd outside the instance at626, and calls permission before execution at627. The request is `external_directory` over `path.join(dir, '*')` (lines263–278). Thus parent `/workspace` can require approval when the active instance is its nested recipe directory. Headless run rejects permission asks. This proves the permission mismatch; the retained null-output event alone does not prove the precise error text or explain every absent terminal event.

GO for the proposed minimal repair:

- Add an optional actual working-directory input to the existing instruction generator, default `/workspace`, and pass the already validated handoff cwd from its real manager caller. Preserve uploaded/source absolute paths under `/workspace` and result paths under `/artifacts`. Do not relocate inputs or stage them twice.
- Managed OpenCode external-directory permission admits `/workspace/**` as the existing owned input/source/workspace tree, retaining `/artifacts/**` and webfetch/websearch deny. Do not allow `/`, arbitrary HOME trees, or global automatic approval. Preserve current protected-config guard and native preparation/task parity.
- On native tool status `error`, when output is absent, use only a string `state.error` as bounded tool-result text. Do not stringify arbitrary error objects or replace useful output. Preserve call correlation, toolError, native exit metadata, normal recoverable tool-error semantics, final stop requirements, and existing manager credential redaction.

No new runtime abstraction, gateway, lifecycle, retries, or broader filesystem policy is needed. QA egress omission is a separate proven operational cause already corrected; this repair does not change egress or CA trust.

## Causal regression criteria

1. Generator defaults retain ordinary `/workspace`; explicit nested cwd is rendered accurately, while source/upload/artifact locations remain correct. Manager integration must show the actual recipe handoff reaches the generated AGENTS.md, not merely unit-test an unused parameter.
2. Execute the real helper/profile generation in the existing portable fixture: selected nested cwd plus parent `/workspace` and sibling source path are admitted by the native rule semantics; `/artifacts` stays admitted, unrelated outside path does not gain an allow, web tools remain denied. Assert exact generated rules and preparation/task caller parity. Do not claim a mocked permission checker is a live native proof.
3. Parser fixture uses the genuine error envelope: `status:error`, absent output, string state.error. Result retains bounded reason and toolError; existing nonempty output wins, object-valued error is not copied. Existing top-level fatal and missing-terminal rejection tests remain unchanged. Retain manager redaction lineage.
4. Following local gates and independent returned-delta review, root repeats the already authorized selected-source live scenario, with actual nested cwd, source-private bytes and artifact checks. Do not weaken failure auditing, invent success on CLI0 alone, or auto-retry the model in product code.

Existing targets suffice: `claude-md-generator.ts`, `sandbox-manager.ts`, `assets/harness-prepare.py`, optional `opencode-event-parser.ts`, and their current regression suites. Generator shared default compatibility is required; no other runtime policy change is intended.
