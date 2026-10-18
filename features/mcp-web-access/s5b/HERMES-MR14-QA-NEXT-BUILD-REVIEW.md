# Independent review: fresh MR14 QA Next build

2026-10-18, Astra. **Scoped GO to bind these exact bytes into the GO-false paid-package preflight.** No service/startup, DB, E2B, provider, paid admission or product edit. This is artifact verification, not a running UI acceptance test.

Worktree `/tmp/cloudru-manus-s5b-hermes-final-review` HEAD is7a5687be412f64070dbfe68889ed82a5e9dd7915; git status --short and tracked diff are empty. Build log `/tmp/manus-s5b-mr14-qa-next-build.log` shows Next15.5.27 compile, type/lint,8/8 static-page generation, final optimization/traces and expected route table completed. The log notes generated TypeScript configuration adjustments; tracked tree is clean at review time. No rebuild performed by reviewer.

## Independently verified artifact identity

Output apps/web/.next-s5b-retained-qa, BUILD_ID3m4s5eEEpP8zdG_MmQfeu:124regular files,40directories,3,848,065bytes, no symlink/nonregular entries. Every path/size/mode/SHA in root `/tmp/manus-s5b-mr14-qa-next-manifest.json` matches disk; directories are0755. Root file-list canonical SHA bfd013a6a538c14e6127c06eb8e79b45098f44120c75761d7522cbb0f2fe9415 reproduced. Initial lexical ordering difference was serialization only, not byte drift.

Separately reimplemented full directory/file/mode serialization and reproduced Sol tree SHA **8a2f71ed0015b50091b2446f525bfadc7249fb8089f3b303233403b0a2ecb9c1**,164entries. The two hashes intentionally identify different serializations; bind both unambiguously, never compare them as the same algorithm.

All required-server-files entries exist and all server NFT trace references resolve. This supports build completeness in this worktree. Output is a normal Next distribution with dependencies, not a standalone deployable tree by itself.

## QA routing and dependency ownership

routes-manifest.json afterFiles rewrites /api/:path* to http://127.0.0.1:4234/api/:path*. required-server-files.json config._originalRewrites contains that same destination; config.distDir is .next-s5b-retained-qa. Emitted server/client chunks contain ws://localhost:4234. No main http://127.0.0.1:4210, http://localhost:4210 or main WS4210 origin was found. Numeric4210 in server/chunks/250.js is module identifier74210, not routing; numeric matches in trace/tsbuildinfo are not evidence of a main origin. No localhost3000 default origin was found. Runtime browser origin/listener behavior still requires actual later QA startup checks.

Tracked package-lock SHA44399c5c8bc4350826b7245c96eb2caeefcaa2dacacf40db05cb530cdd2256b3. Installed node_modules lock SHA8892d0efe1910bd57bef5d395eed3696e48229b0e6a49f9beaf6354ffe4f3a27. Lock, installed lock and actual Next package agree on15.5.27. Root node_modules is a real directory rather than an alias to another checkout.

Independently hashed installed dependency tree:31,877files/35,463entries/730,359,574bytes, SHA **980638d7cd399a6167e466512d73071c73f7d7a5f2280da1549b414d665048dd**. Symlink targets resolve inside the same candidate root; none escape. Root/installed lock package counts differ because their scopes include workspace/optional installation metadata; this does not invalidate the byte-bound installed tree. It is not proof of a fresh npm-ci provenance chain or an audit of every dependency.

The dependency-tree algorithm records workspace symlink targets without recursively hashing target contents; final package must separately bind actual workspace source/compiled entrypoints and transitive startup modules. Git cleanliness and selected module hashes are complementary, not substitutes for untracked build artifacts. No mutable dependency tree should be shared into launch without rechecking the exact bound tree.

## Remaining operational gates

Replace the old9Ggu retained-build expectation with this exact fresh artifact only through the reviewed GO-false package binding; do not silently reuse the old manifest. Verify source/dist/server/asset/dependency/QA tree again before launch, keep QA4234/3234 separate from main4210/3210, and use the exact custom dist directory when starting Next. Any post-build modification, cache write or changed file mode alters the full-tree binding and requires explicit reconciliation, not a disabled check.

Actual UI/auth/session/readiness and task flows are not exercised by this review. Existing source-local/browser evidence remains separately scoped; final one-task package, task-owned wrapper witness, fresh retained conservation and owned startup readback still require independent acceptance. This GO does not approve those operations.

Only this review note written. dz recall consulted.
