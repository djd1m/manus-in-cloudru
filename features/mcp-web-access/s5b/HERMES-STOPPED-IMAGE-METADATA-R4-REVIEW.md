# Independent review: final stopped-image metadata r4

2026-10-18, Astra. **Conditional scoped SOURCE GO for one root-bound stopped-container extraction, only after the separate exact-context diagnostic confirms its required fields.** No automatic execution/retry, E2B/provider or paid-task GO. Reviewer performed no SSH/Docker/VM action.

The first r4 handoff was superseded before final approval. This review covers only the final hashes independently observed and confirmed by root:

| File | SHA256 |
|---|---|
| host.py | 26ca2240d5605fb8835102840de9ad9868e0bfb471501da68929b4150874a824 |
| remote.py | 00d24eaf823ddebd76c5ff5353ca1c97f6c06239594aa42e133ded55fc4a5860 |
| test_offline.py | 08d600567a87e6fc0f5b69f1cf7ea710a7974f8eaf37edf4467db45d3bf3a059 |
| package.json | 5c52fc4c8a3ac1924d85dbfec9b60a60daed5b78fb3c04823c71690d32e059d5 |
| binding.json | e27a1965851db9ee5d55714b20afafcef9e1119169e7018360e649d5aa00b013 |
| REVIEW.md | 18facc8084d386cdd3efca46a9cb19ea78bd53e16977d14d773943637595514f |

Independently ran all25 offline tests: PASS, including safe pre-create template/spawn failure, create rejection/timeout, known-ID preservation through later failure and prior typed-absence/deadline/tar/ownership cases. Exact r4 receipt path and reviewed-package binding match; receipt absent and both GO flagsfalse. No approval applies to superseded00d005… package bytes.

Cached-image inspection now uses two source-qualified projections: ID+RepoDigests and separate Config.Volumes. It retains exact immutable identity/no-volume checks. Root's read-only Docker29.9 observations explain why this is a justified compatibility repair, but old r3 no-CID receipt still cannot be relabelled definitely pre-create or cleaned up.

Fixed lastStage/createEntered/knownId/errorCategory fields are emitted before generic information is discarded. createEntered is set only after Docker Popen succeeds; known CID is retained before owned-container inspection, allowing safe later cleanup diagnostics. Pre-create OSError/Unicode errors produce safe stage data with no claimed create. Bounded stderr is reduced to allowlisted categories; raw messages and secrets never enter host receipt. Host validates stage/boolean/category consistency. Cleanup has separate fields rather than overwriting primary failure stage.

Prior safety remains: one create/no retry, immutable cached ID/pullnever, networknone/read-only/restartno, no start/exec; bounded public tar parsing/symlink resolution and pinned CLI/wrapper hashes; exact owned image/name/label/stopped/no-mount checks before rm-v; typed exact NOT_FOUND with three known-ID/name rounds; unknown create repeated absence remains UNKNOWN; pre-Popen absolute deadlines and extraction35s/cleanup60s. Final metadata qualification requires known matching CID and independent reconciliation, not arbitrary command success.

Root must review diagnostic booleans/stages rather than exit0, then make and bind a separate one-extraction decision. Preserve old r3 UNKNOWN and its unique ownership name for follow-up; this new source GO does not settle its daemon outcome or waive future readback. Any new failure remains failed/unknown with no automatic replacement. Actual returned public file UID/modes/link chain/interpreter hash and template lineage need independent acceptance before paid witness binding. Actual Docker-cp archive behavior remains failclosed if unexpected; no parser relaxation is implied.

Only this note written; source/package/product/accepted docs unchanged. dz recall consulted.
