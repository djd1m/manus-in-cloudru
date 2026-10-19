# MR17 read-only adapter independent review

2026-10-20. Exact HEAD **14d99832b26bc9df3a6669305dddc00539ef39a3**, worktree `/tmp/cloudru-manus-s5b-hermes-next-ops-review`. **NO-GO for the real current22 preflight adapter.** It correctly keeps admission false and contains no intended startup/provider/task calls, but the real input contract cannot pass and executable trust checks have gaps. Read-only source/artifact inspection using code-critic principles and dz recall; no CLI, DB, network or service operation. Offline test source inspected, tests not run by reviewer.

All line references below are in scripts/qa/s5b-hermes-n2-next at this HEAD.

## Blocking input-contract defects

1. **Real Git identifiers rejected** — readonly-v2.mjs:25,41. HEX is64digits but is applied to candidateTree and oldSourceCommit. Actual reviewed tree54ad2ff68b10e027bf754ce7a292a41bb46965dd and old commit7a5687be412f64070dbfe68889ed82a5e9dd7915 are40digits. Every honest binding fails before observation. Test binding uses fabricated64digit values and therefore hides it. Use separate Git-object and SHA256 validators; test actual public40digit identifiers.

2. **Wrong accepted observation manifest** — readonly-v2.mjs:15,50 and readonly-v2.example.json pin original63112b3a… rather than the requested refreshed accepted manifest **8ab38bcf514ed8091b615b03a46d3870bcbe5f50b9ba8e4c90038fd3acc3b985**. Projection b7565a… is deliberately unchanged, but that does not make observation manifests interchangeable. Bind the refresh and corresponding independent review; keep the old reference as historical provenance, not an undocumented fallback.

3. **Candidate manifest schema mismatch** — readonly-v2.mjs:130–159 reads nodeModulesTree; the actual reviewed source manifest **baf57bcc672118f5fe79ce6f4d46258a668407715c61114c1f543a7f105d697d**, schema s5b-hermes-next-source/1, has **dependencyTree**. The correct manifest always fails line135. Consume the actual versioned schema explicitly and verify its declared dependencyTree/module hashes; do not rewrite reviewed input bytes to fit an invented interface.

## Security / provenance findings

4. **HIGH: check-use split for executable external helpers** — readonly-v2.mjs:185 validates external collector/projection hashes, then195–196 `require`s their paths after unrelated asynchronous work. That reopens potentially changed files; verified bytes are not what is necessarily executed. The newly bundled exact reviewed collector/projection already exist: use those pinned local helpers rather than requiring arbitrary external paths. Freeze/check the complete executable dependency closure, including readonly-binding.mjs imported at line8: its URL/file checks are not covered by adapterSha or SOURCE today. A separate review of only readonly-v2.mjs SHA does not bind that security code.

5. **HIGH: private input TOCTOU reintroduced** — readonly-v2.mjs:57–63 calls the descriptor-check helper but then lstat/readFile reopens the pathname, following a replacement link. Hash comparison rejects wrong content only after reading it; it does not preserve the claimed private regular-file/containment read boundary. Return verified bounded bytes from one O_NOFOLLOW descriptor with fstat identity/owner/mode and canonical containment checks; parse/hash those same bytes. Apply the same principle to consumed source files where exact identity is claimed. `checkExternalFile` is a predicate, not a safe byte supplier. Test link/inode/parent replacement at the actual consumption boundary.

6. **HIGH contract gap: no actual DB/schema identity probe** — readonly-v2.mjs:200–219 validates URL text and directly invokes collectors. Neither collector nor db-target issues current_database()/current_schema() before selected queries. Exact fixed URL slots are a useful improvement over turn3, but the requested actual target proof is absent. Add identity verification inside the same bounded READ ONLY transaction before projection queries; wrong/missing/ambiguous results fail. Keep fixed QA/main targets and reject override query parameters. State whether this adds transactions or runs within the existing four; do not hardcode four without testing actual calls.

## Tests and scope

readonly-v2.test.mjs tests shape/isolated functions and observeTwice with both fake collectors and an injected no-op inspect callback. It never drives runV2 through real manifest parsing and candidate verification to fake Prisma, so it cannot detect findings1–3. reviewed-helpers.test.mjs proves intended transaction statement ordering, but its write-refusal test throws from the mock itself; it is not evidence of real PostgreSQL enforcement. No live evidence is claimed from these tests.

Minimum repair validation: add a successful whole-adapter offline orchestration using representative exact public manifest shape and40digit Git IDs, fixed fresh-reference binding, verified bundled helpers, and injected clients; retain strict runtime constants while constructing fixtures at an appropriate pure dependency boundary. Assert all inputs/preflight refusals happen before client construction. Add wrong schema/host/port/database/actual DB identity, helper/import mutation, file-replacement and projection drift/timeout/disconnect negatives. Ensure bytes used and bytes verified are identical. Do not upload private projections/configs or relax hashes to obtain a green test.

The preview remains data-only; existing22/5/8/spend4/4 reference and post-policy digest are appropriate invariants. This review does not request startup, SID control reads, policy application or admission inside the read-only adapter. Fix the narrow executable observation path first; startup remains separately versioned/reviewed.
