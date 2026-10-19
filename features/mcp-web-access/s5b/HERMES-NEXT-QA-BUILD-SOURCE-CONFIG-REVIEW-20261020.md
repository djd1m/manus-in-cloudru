# Independent next-QA build/source/config review

2026-10-20. **Scoped GO to use these exact artifacts/config draft in further startup-package preparation. No startup, policy application or admission GO.** Local file/source inspection only; no build/test/service/DB/provider operation or artifact edit by reviewer. dz recall consulted.

Worktree `/tmp/cloudru-manus-s5b-qa-next-build` HEAD **413552ee3ed6e6ba51668d6c83e59fa360438fee**, tree **54ad2ff68b10e027bf754ce7a292a41bb46965dd** verified. Tracked source clean; only the new custom dist is untracked. Production apps/packages/template/package-lock scope is unchanged from the locally accepted merged productcc6331b7…. MR15 renderer fix is therefore present; old R8C UI bytes are not being reused.

## Exact artifacts

Private directory `/tmp/manus-s5b-hermes-n2-qa-next-20261020` is0700; manifests/config0600. Independently verified:

| Artifact | SHA256 |
|---|---|
| build-manifest.json |a4cf343add52be82bbdd0d4f7731c81dc64150a8a59ed0d4c9bb51f3d66f6755|
| source-manifest.json |baf57bcc672118f5fe79ce6f4d46258a668407715c61114c1f543a7f105d697d|
| api-dist-manifest.json |0cee8eca37791a2a1c5b799c8bf3443fcd540e46acd5b56cc36c964d00b7dad4|

Next dist `.next-s5b-hermes-r9`, BUILD_ID **mFcDMiUOoeOt5eExOVCwD**:122files/38directories including root/3,833,993file bytes. All paths/types/modes/sizes/file hashes match exactly; no extra/missing/changed/symlink/nonregular entries.

Its declared tree **fad6cd68347b2b07bda0f4f54a6806fa260d768a58e68397ca6ce4c5be25bc73** is SHA256 of compact JSON entries preserving object-key order path/type/mode/bytes/sha256. It is **not** the old sorted-object-key algorithm: sorting keys givesa7014cb6…, not artifact drift. Existing JS buildManifest yields **a025644c6f0620b830a13966a26712759078aefb5468947b4cf90b0fd61ffdb7**,122files/37directories excluding root. Future verifier must explicitly bind the chosen serialization/counts; old r8 hardcoded124/40–41 gates cannot be reused.

All18required-server-file paths and1,461references across12NFT traces resolve. Routes and required-server config both rewrite /api/:path* tohttp://127.0.0.1:4234/api/:path*. Emitted code containsws://127.0.0.1:4234 and no checked HTTP/WS localhost/127 origins on4210or3000. Runtime proxy/auth/WS behavior remains untested here.

All26selected source/dist and7module hashes match source-manifest. Independently recomputed complete installed dependency fingerprint:31,877files/35,462entries/730,359,538bytes, **b2fcd06c17d8f01fec8c09111c78ad3b86296a08ef89e059d14edac812d118ca**, equal to that manifest. Tracked/installed locks remain44399c5c…/8892d0ef…. Do not substitute the old worktree's different dependency fingerprint.

New full API-dist manifest matches all274files/11child directories/1,526,120bytes; entrypoint index.js SHA **6814d05307a4cc19f881b8acd314b34d7f66448b768cbfe8dd840a82a7ff2dd4**, tree **f8f8e01d2bf63329a3f573d9574bd3f614214727d1c44226128a305aa8f7c5f0**. This schema uses numeric modes, excludes root and omits directory byte fields; do not mix it with the Next manifest serialization. It closes the previously missing API entrypoint/full apps/api/dist binding. It is not alone a complete execution closure: node_modules workspace symlinks do not recursively hash packages/db/shared/sandbox compiled targets. Future startup must separately bind all loaded workspace dist trees or prove their complete imported-file closure, beyond the26selected files.

## Methodology and policy scope

Root reports clean npm-ci/full-build and corrected explicit public build environment. Actual artifact routing/dist verifies that correction. Root .env is not a reliable source for a workspace Next invocation; explicitly passing NEXT_DIST_DIR/API_URL/NEXT_PUBLIC_API_WS_URL is appropriate. The initial default-dist output is not this accepted candidate. Historical build environment/no-provider invocation is operator-reported, not reconstructed by reviewer from output bytes.

Restoring only generated tracked files and removing untracked build cache is acceptable when the final artifact itself is enumerated/validated. Compared with prior clean r8, the count difference includes absent .previewinfo/.rscinfo and SWC directories; do not call all such Next-generated cache generically interchangeable. Required runtime artifacts/references resolve, but no production startup was performed. Newly generated runtime cache must be classified explicitly later; never delete it or disable checks merely to match an old count.

Config draft again independently differs from retained qa.env in exactly3lines: revision s5a-live-4af6-v1→s5b-hermes-n2-one-20261020-v1 and caps4/4→5/5. All other bytes/parsed fields match; same account/credential reference, no retained file or DB mutation. No whole-env/secret hash is emitted. Qualified Hermes descriptor remains public hashb7846bf6… as before; this does not itself prove current runtime readiness or enable budget.

## Minimal next startup executable, still closed

Implement one versioned GO-false startup-only driver, reusing reviewed bounded collector/conservation/process/control helpers. Inputs: accepted current stable22/reference refresh, immutable R8C history, exact new source/API/workspace/dependency/Next manifests, qualified descriptor, private config draft, and a separately approved policy-only transition. No admission driver or POST in that slice.

Before spawn: exact input/private-file/effective-environment/DB-target checks, clean QA ports, fresh current22safe equality and actual old account4/4 revision/spend4/4 with no active/open work. Suppress accidental synthetic root-.env/ambient inheritance; derive API environment from the reviewed QA config and give UI only its needed nonsecret settings. Account for **28**historical SIDs (old27plus R8C's retained SID), derived from immutable history rather than copied old count, under whatever separately reviewed direct-readback scope is required.

Persist startup/transition intent, spawn only new owned API/UI groups. Product syncWebPolicy may apply the declared revision/caps5/5; post-start comparison must preserve all old22data and main exactly while allowing only that approved QA account-policy overlay. Record actual policy outcome even on health failure; do not auto-refund/rebase/rollback after unknown activity. Verify new PID/start-time/listener/cwd, direct bounded health and original build plus explicitly classified cache changes. Failure invokes identity-bound cleanup with UNKNOWN honest; no automatic restart.

Independent actual startup/policy review then binds its receipt/new PIDs. Current owner/Hermes readiness and exact one-task allowance/admission/witness/UI/cleanup remain separate. This artifact review does not authorize the executable, its budget mutation or a task.

## Workspace closure addendum, same review date

The subsequently supplied private regular/current-owner0600 `workspace-dist-manifest.json`, SHA **c73d0e36de2a0de279351eee3e7c4c81080bc2f6f55678bfa4b66685a478098a**, closes the specific workspace compiled-target gap above for packages/db/shared/sandbox. Independently matched every entry against disk: **275 files, 4 child directories excluding package dist roots, 2,302,114 bytes**; no extra/missing/changed files or symlinks inside those dist trees. All three node_modules workspace links have the declared link text and resolve to their corresponding canonical checkout package directories, treating /tmp and /private/tmp consistently.

Tree SHA **ac508584d4d2f475a61cf77d12208b8f974399f8535e0aaecb921a83d8035f2f** matches compact JSON.stringify(entries) with the manifest's exact package/traversal order and object-key order; globally sorting entries is a different algorithm. A first reviewer comparison assuming global lexical order differed only in ordering; per-path entry equality and the declared serialized digest pass. The future startup verifier must pin this manifest in addition to full API/Next/dependency/source manifests and validate these exact trees/links before spawn. This addendum removes the identified data-binding gap, not the remaining executable/startup/runtime acceptance gates.
