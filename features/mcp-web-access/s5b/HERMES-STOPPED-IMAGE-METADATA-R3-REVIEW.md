# Independent focused review: stopped-image metadata r3

2026-10-18, Astra. **Scoped SOURCE GO for root to bind one stopped-container extraction using r3.** No remote/Docker/E2B/provider action or flag change by this reviewer. Actual metadata and cleanup still require independent root readback and review.

Root correctly caught a stale r2 manifest receiptPath that my r2 review missed. r2 executable would write its own receipt, but its manifest named the original package; r2 must not be used. r3 fixes both the declared path and runtime enforcement rather than merely editing review text.

| File | Verified SHA256 |
|---|---|
| host.py | e5fd4edf657edaf3fe4b061ed53adedeb5f9eaee8cd26f452df202c93dfbd08c |
| remote.py | 3213053af12a709c9b60ec69f1cd9d272e2fe7eefda0faf28e49423e8d699f49 |
| test_offline.py | fe8513bc0ca7e7e9551cd5424da3337bdf59bbf8786cb0a308d2cd2d7df20c33 |
| package.json | e976ef8bbd968c6746ae0c275df256492c9ad95f0feae14d0858c0beec575707 |
| binding.json | 7bea20cdeeab49e02c535d19ab790f8feac927ef81803a3f1262d9cca2db0ec0 |
| REVIEW.md | 375baa2b7e6606c90a038e290d45bb34d20579390d45fe8a16432119fc6245c9 |

Independently ran all20 offline tests: exit0/OK, including stale manifest-path refusal and prior typed-notfound/unknown-create/deadline/tar/ownership negatives. Host ROOT and RECEIPT, package.receiptPath and binding.reviewedPackageSha256 agree. validate_receipt_path executes after the closed GO gate but before receipt creation, pinnedSSH parsing or remote calls. A wrong old path raises ReceiptPathBindingMismatch.

Root directory is a real0700 directory; reviewed files are not symlinks; no receipt exists. All GO/review flags remainfalse. Old-root reference in the negative test is intentional; executable ROOT/manifest points only to r3. The system /tmp→/private/tmp convention does not alias r3 to an earlier package. Historical build/template/plist paths remain deliberate evidence inputs, not stale output destinations.

remote.py is byte-identical to reviewed r2: one never-started immutable-image create; no pull/build/start/exec; ownership-checked rm; typed exact ID/name absence; unknown create remains UNKNOWN despite repeated absent observations; deadlines checked before Docker spawn; bounded public tar/symlink/hash extraction without env/config output. Docker29.9 read-only compatibility facts supplied by root support image/flags/notfound formatting, not an actual extraction result.

No remaining blocker in this focused correction. Preserve r2 unchanged and bind revised execution flags/package hash only through root's separate decision. This is not paid N2/F2/runtime acceptance or permission for automatic retry. Only this note written; dz recall consulted.
