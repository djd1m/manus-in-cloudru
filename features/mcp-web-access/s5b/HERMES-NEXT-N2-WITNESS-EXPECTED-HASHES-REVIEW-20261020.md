# Independent expected wrapper/CLI/interpreter hash provenance

2026-10-20. **Scoped GO to pin these three public-file hashes as EXPECTED next-N2 witness values without another sandbox/probe. No actual same-task witness, admission or keyless E2B GO.** Local provenance/source/receipt inspection only, after dz recall; no DB/control/provider/browser/VM operation.

| Witness field | Expected SHA256 |
|---|---|
| wrapper |e86cdb82058c69052589f39473de05af06b0e853cf3c6cedb1880d6c4206babb|
| cli |7fa0602a9f388de08b3ad951af02b7d113b3716fdfc77b63d00373a32d947ca9|
| interpreter |18e5076d335579021f66100894222c763322c2a84c8eb78ad572e099b37de56f|

The GO=false keyless-v2 binding is only a consumer of these values. It has no executed receipt proving them and remains live NO-GO for its unresolved dual-stack isolation claim. Expected-hash provenance instead comes from the already independently reviewed actual stopped-image extraction and immutable build/template lineage:

- `/tmp/manus-s5b-hermes-stopped-image-metadata-r5/receipt.json` actual SHA **3d174e205f3fca360bee8017da502fd51e5ef6daf783686d1465ad09ff83fead** still matches `HERMES-STOPPED-IMAGE-R5-ACTUAL-METADATA-REVIEW.md`. Its public metadata contains the exact three hashes: wrapper4552bytes, CLI309bytes, interpreter18248bytes, each0755/UID0, with the accepted symlink/shebang chain and successful owned stopped-container absence. No running guest was observed by that extraction.
- Build receipt `/tmp/manus-s5b-build-ops-attempt2/build-receipt.json` SHA **af358896183cda4db58914063b74f2e78487726deb1936ba293888a6b7947f04** records PUSHED_IMMUTABLE image08caca22…. Template receipt SHA **085f287c6446bc26f43b4b2a92e394f49c32d02162e5f00d16cf0251bc63ed7e** records TEMPLATE_READY_NOT_ACTIVATED for templatefstht3j1ly1ih3tfrg5f/buildaf67c813-c950-46d4-b357-40e35bb3bca9. Independently checked its image equals build immutableDigest and stopped-image receipt imageDigest, with matching template/build flags.
- Current qualified descriptorb7846bf6… matches the keyless-v2 asset pin, selector/build/template and launcher hash. Actual current `e2b-template/run-agent.py` hashes to the expected wrapper. Earlier independent wrapper bridge review and keyless CLI receipts independently support wrapper/CLI identity; current R8C binding uses the same expected CLI/interpreter values.

**Important correction:** current operator-observed-build descriptor's `imageDigest` is **null**, not08caca22…. Equality of old/current null imageDigest does not establish image provenance. The explicit historical build→template→stopped-image chain above provides that provenance; the descriptor's exact selector/build/operator revision links to it. Do not invent a digest in the descriptor or present its null field as OCI attestation.

Current MR19 diagnostic witness bytes equal the reviewed diagnostic **c93fb7467dd08b5a4aca5f3b084ed3cea5b8b21bfc07bd8a9a4623c10d681d08**. It preserves the original acceptance predicates and fixed safe refusal classes. The observed console script is `/opt/hermes/.venv/bin/hermes`, reached from `/usr/local/bin/hermes`; shebang `/opt/hermes/.venv/bin/python` resolves through `/usr/local/bin/python3` to `/usr/local/bin/python3.14`. These exact expected files/routing justify pre-pinning the public hashes rather than learning expected values from the next paid task.

The live witness must still sample the actual new task's running owned SID, wrapper/child parentage/session/start ticks/argv flags, exact resolved interpreter and public hashes within the original deadline. Any changed selector/build/asset/launcher/shebang/image qualification reopens review. The interpreter hash covers the resolved18248-byte executable, not all loaded Python libraries or memory; image/template provenance is a trusted-deployment assumption, not hostile-guest attestation. Historical R8C's12unavailable probes remain unresolved; these expected values cannot restore that witness or guarantee the next observation will succeed.

Bind this provenance note and the exact historical receipt hashes alongside the expected witness hashes in a new reviewed private execution binding. Do not flip the keyless-v2 GO flag, create a diagnostic sandbox, or consume a task merely to reconfirm already accepted expected bytes.
