# Independent KCLI-1 relay-lifetime correction review

2026-10-18, GPT-6 Astra. **SCOPED GO for one bounded keyless direct-Hermes-CLI diagnostic after root binds the reviewed bytes and actually confirms the external watchdog. KCLI-1 closed by source inspection. This is not paid/app admission GO or automatic full product-launch F2 acceptance.** No script/test/resource/model/provider execution performed by reviewer.

## Exact corrected bytes

| Artifact | SHA256 |
| --- | --- |
| qualify-full-cli.mjs | 9f3cfc0551db4f745d70b124b10a5e9b090aebc399eb46f293c3f8ac21d98ddc |
| relay-lifetime.cjs | daa0f5e58a16c4e27741edfbb9485c86278e934522a4b5f18cc48f31bf99b54a |
| relay-lifetime.test.cjs | af22d2066676bf2afdcc5f5e18b2388a57d808845d475a0bf03ba78f6a2aff86 |
| package.json | 79d1b9afac94cec7d4b4d727222903a9a4286e21ac808d2ebe4fe222f45219ac |
| binding.json | d9e7e0b6d29118f231018239e199dc3bdad6c7eafee51118a3aeae543f3c0b33 |
| offline-tests.json | 826298e2bb9165906fdb4b20ccc4721870a314021fb892207b844b3bbe5762a3 |
| REVIEW.md | 5b0222741d2b5814e55641327ac39b3e40149cff1af857d570437179f23fbbd5 |

Driver diff against archived review1 consists of helper hash binding/import and replacement of the third relay argument. New helper is hash-checked before dynamic import. It returns only existing absolute workCutoff and refuses nonfinite inputs/insufficient35s remainder; it does not construct a new later deadline. Real startTaskMcpRelay now uses that shared cutoff for guest background lifetime and callback sends. Outer bounded startup wait remains12000ms; relay's own startup cutoff remains10000ms. The old12s whole-lifetime failure mechanism is removed.

The new fake-clock helper test proves arithmetic at20s/29.999s/boundary and insufficient remainder. It does **not** instantiate the maintained relay or execute real callbacks; receipt/prose must not call it an actual wire-level callback test. This test limitation does not reopen the now-explicit correct source argument binding. Actual diagnostic remains the next resource-level observation.

## Resource/safety scope retained

Exactly one create; guestTTL120s; host180s; work≤100s after observed create and host−30s; two serial CLI controls≤30s each; fake-model requests≤6/control and12total; streams≤256KiB each. No deadline/timeout/provider/egress expansion, new VM/build/image/install or app task. Existing compiled source/SDK/asset bindings and strict-TLS/minimal dummy-local-env/fake-host/stream parser/owned port closure/late-handle/GET404 predicates remain the prior reviewed ones. Current binding GO=false, watchdogConfirmed=false, SID/PIDsnull and receipt absent.

Root changed only directory mode to0700; independent stat now confirms0700, without file hash changes. Before execution root must genuinely install/confirm the bounded external watchdog, recheck exact hashes/source/selector and enable only this diagnostic's GO. A boolean alone is not evidence a watchdog runs. Any changed control, source, environment, cleanup or unknown create outcome stops without a second create/retry.

## F2 interpretation and next gate

Current harness still invokes the real Hermes executable directly, with product-equivalent CLI flags and a handcrafted isolated keyless profile, and records productLauncherExecuted=false. A successful red/green can prove the real CLI filter→catalog→maintained MCP callbacks→structured stdout seam. It does not execute run-agent.py identity/env loading/signal behavior or the production guard/config generation path. Preserve this partial label until independent source-equivalence bridge or an appropriately revised wrapper control closes the defined remainder.

See HERMES-DIRECT-CLI-SOURCE-EQUIVALENCE-BRIDGE-PLAN.md for exact comparisons and the option to replace both planned controls with wrapper-backed controls within the same one-sandbox/two-invocation envelope. That would be a new exact-byte revision requiring review, not an extra unbudgeted control after this package. No blanket native/product F2, real FM/TinyFish task, artifact/UI N2 or release acceptance follows from this scoped diagnostic GO.

Prior NO-GO artifact and failure rationale stay archived. Root must review actual completed control/source/cleanup receipt before any later inference or paid continuation.
