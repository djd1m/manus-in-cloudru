# Independent semantic review: local-only docs recording amendment

2026-10-19. **Scoped documentation GO. No test/merge/activation or live-admission GO.** Reviewed only candidate working-tree diff in openspec/changes/native-managed-web/acceptance-map.md against HEAD28c4f30651d340561bbee9ad8ce006f0c54b2e42. No tests/code/live operations; dz recall consulted.

Exact amended map SHA **b8fd1bf24a713f7a14a427e85d4fb2fa1bbf5f4d40e8c66f3e6056793840f7c4**. Unchanged docs/evidence/feature-manifest.json SHA **83b04def7631e9220ec8af1853f9aebdf9a2fb09b0f82af1224499c2eb695a84** contains exactly14existing feature entries and no native-managed-web/S5b acceptance entry. Their verify arrays include local unit/DB/browser/build commands, including test:e2e:mcp; refreshing their snapshots establishes that declared local verification, not paid all-runtime S5b acceptance.

The two-paragraph amendment correctly separates owner-authorized local source merge from final S5b acceptance. It permits recording existing feature regression snapshots only after their isolated commands pass, while native scenarios/final independent review remain pending. It does not relabel mock API/browser evidence as retained authenticated UI or wrapper evidence. The previous blanket prohibition is explicitly replaced rather than silently ignored.

New2026-10-19 TinyFish authorization is appended as a separate future budget/admission decision. Historical22/5/8, spend4/4, user15 and consumed prior scope remain unchanged; no new package is claimed reviewed/executed. This matches the owner's new instruction without treating available balance as an already-open execution gate.

No blocking semantic drift found. docs:record still executes its real deduplicated verify scripts in the approved isolated environment; it is not a metadata-only bypass. Current full MCP E2E failure remains a failed gate until the required rerun succeeds on the new owned disposable target. Preserve earlier failure evidence. Successful recorder plus docs:check and final clean source/review are still required before local merge; activation/publication and S5b native acceptance remain separately gated.
