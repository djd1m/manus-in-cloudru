# Independent r8 QA Next artifact review

2026-10-18. **Scoped artifact GO to bind these exact bytes into a new GO-false operational package. No startup/admission/runtime/UI acceptance GO.** No service, DB, network, provider or task operation by reviewer; artifact/product untouched. dz recall consulted.

Candidate HEAD7a5687be412f64070dbfe68889ed82a5e9dd7915/treef723dc753fddddf4eab8b22f5385316ca000ba6b match. Tracked git state is clean; the new apps/web/.next-s5b-retained-qa-r8 directory is untracked. Build log shows Next15.5.27 compilation, types/lint,8/8 static pages and optimization/traces completed. It reports automatic TypeScript include adjustment; tracked configuration is restored and clean at review time.

## Independently reproduced identity

Dist `/tmp/cloudru-manus-s5b-hermes-final-review/apps/web/.next-s5b-retained-qa-r8`, BUILD_ID **DtgiPs3aL_9bgHJ_Vl0kv**,124regular files/3,848,312file bytes; no symlink or nonregular entry. Independently enumerated every file/directory and verified exact path/type/mode/size/hash equality against the complete private manifest, with no missing or extra entries.

| Artifact / algorithm | SHA256 |
|---|---|
| complete manifest file |92ea2c78b82733652f4bf7d2a0323f243ca4f2980a7bb3f78bd9558d29deda06|
| Python manifest entries serialization |ae91de86f316d12017975089460a40d95e0e090d4cb5fdb2ea312d2810c00cae|
| existing JS buildManifest serialization |832096794fe210c0bed3007a1b9a91d22111642ac83939644a3d60f6a2463363|
| build log |02c90d4f915ac4884c7d1f3b5f08768d4ebd5eb44e01df0670091f7957515d79|
| dependency manifest/tree serialization |7137fe937dc1dcc260014485b150362134509f21ecb0390ece46c1546b82a82f|
| preparation note |7aa0d03f2187bb288289d6f2cc8ef2b153b51ffa098c34503f17088f0dc63b9e|

Python enumeration includes the root directory as path '.', so41directories means the same40child directories counted by JS. Python entries include directory stat sizes, root metadata and object-key serialization; JS excludes root and uses directory size0 tuples. These hashes intentionally differ. Never place the Python hash in a JS gate or compare41with the JS40 expectation. Directory stat sizes also make the Python tree identity filesystem-specific; this is an exact local artifact binding, not a portable reproducible-build claim.

Complete build/dependency manifests are owner-only0600. Independently enumerated installed node_modules and reproduced every entry and its serialized digest:31,877regular files and41symlinks; all link targets resolve inside the candidate. Workspace symlink targets are recorded rather than recursively traversed, so actual workspace compiled/source entrypoints still need separate operational binding. Tracked/installed lock identities remain44399c5c…/8892d0ef… as recorded in the manifest.

## Routing and completeness

routes-manifest afterFiles rewrite and required-server-files config._originalRewrites both map /api/:path* to **http://127.0.0.1:4234/api/:path***. Config distDir is the exact r8 directory. Emitted chunks contain **ws://localhost:4234**. Independent full-file scan found no HTTP/WS localhost or127.0.0.1 origins on4210or3000. This proves baked routing identity, not a live proxy/session/WebSocket result.

All18required-server-files paths exist. All1,461references across12NFT trace files resolve from their containing trace directories. This is a complete normal Next distribution in the candidate with its dependencies, not a self-contained standalone deployment.

Old .next-s5b-retained-qa remains separately present. All124original old-manifest files still match exact modes/sizes/hashes. Its accepted9route-cache files/8directories still match their private metadata supplement. Old cache contents were deliberately not reread/hashed, so the independent unchanged claim is original-build bytes plus cache metadata, not arbitrary cache-payload byte identity or proof that no transient write occurred during preparation.

## Reproducibility and future binding

Preparation note reports a cleared child environment with HOME=/tmp. This did not change the user's shell HOME, but it can change home-relative tool/config/cache lookup; together with existing installed dependencies it is not hermetic build provenance. No resulting material routing/source/artifact defect was observed. Bind the verified output and explicit environment assumptions rather than claiming reproducibility from HEAD alone; future build instructions should avoid repurposing HOME.

Startup must separately bind this BUILD_ID, exact custom dist, the correctly labelled manifest algorithm, dependencies and source/dist/assets, then recheck immediately before launch. Runtime route-cache writes can alter the full tree; a later operational policy must classify those changes explicitly without discarding immutable original-file checks. Fresh full21 conservation, new owned startup receipt/PIDs, readiness, new attempt budget and actual N2 witness/ledger/UI/cleanup remain separate gates.
