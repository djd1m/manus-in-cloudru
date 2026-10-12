# S2 passive ZIP source: actual UI/live acceptance

2026-10-12, product code `9b552cf6677829e6ebd9e1e9c9885562022df695`, isolated UI3222/API4222 and `manusru_e2e` test database. [Passing receipt, attempt2](../../docs/evidence/runtime-harness-s2-live-ui.json); [retained first attempt](../../docs/evidence/runtime-harness-s2-live-ui-attempt1.json).

**PASS for the bounded S2 passive-source scenario**,15 checks. A unique QA user uploaded a two-file ZIP through actual browser UI: `SKILL.md` and `references/marker.txt`. Only the reference contained the randomized marker; task text, SKILL and overlay contained no marker value. The preview showed two files, confirmation saved the import, and the library survived reload. The exact imported card's “Использовать в задаче” link selected its revision without changing the default.

Live Claude/E2B using MiniMax-M2.5 completed the task. Snapshotv2 pinned the imported source ID/digest, selected `SKILL.md` entry, revision and model. Actual browser download of `import-proof.txt` matched all55 reference bytes and SHA256. Reload retained download. A subsequent UI edit of name and overlay preserved source bytes/source binding/entries/default and left the completed task snapshot unchanged.

## First attempt and test refinement

The first live task also completed and returned a source-bound v2 snapshot, but downloaded54 bytes against55 expected; exact-byte acceptance failed. The receipt retains both hashes/counts. The initial instruction requested an exact copy/readback; the second fixture made the copying operation explicit (`cp`, preserve final newline, verify with `cmp`). The second run passed. The one-byte difference is consistent with a missing final newline, but its precise cause was not retained/proven; do not report the first attempt as PASS or claim a product fix occurred. Product code was unchanged between runs.

## Cleanup and scope

One fresh sandbox existed at a time. Both were observed separately and both returned control GET404 after application cleanup. Each unique QA user's tasks, previews, harness revisions/sources, settings and sessions were deleted only from the test database. Existing owner data and unrelated demo rows were untouched. No screenshots/traces/raw prompts/provider streams or credentials were exported; key input cleared after settings save.

This accepts passive Claude ZIP source staging/reference use through the actual UI under the explicit-copy fixture. It does not accept native plugins, startup recipes, other production runtime adapters, arbitrary agent fidelity, Git/network source ingestion or MCP.
