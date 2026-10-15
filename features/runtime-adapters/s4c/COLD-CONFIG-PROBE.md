# OpenCode cold config prerequisite — scoped PASS

One root-authorized keyless Cloud.ru E2B sandbox, orchestrated from this Mac. [Receipt](../../../docs/evidence/s4c-opencode-cold-config.json). Existing pinned selector `dh2mglhusjqfaestfibe:build-b4af1996-a5ed-4efa-98a5-1989428d6433` had expected ready control metadata. Actual CLI reported1.18.35; image runtime marker was opencode and configurator SHA matched the existing c5df83… observation.

The existing image configurator generated a fresh temporary OpenCode profile without any credential requirement. No real FM/TinyFish key was read or injected, and no synthetic key was needed. E2B control credential stayed host-side. Network allowed-out was empty with deny0/0/publicfalse. No model command, provider request, manual package install, image/VM/SG modification or application-code change occurred.

Actual native help listed debug config. `opencode debug config` then exited0 in the bounded operation (approximately4seconds guest time), returning selected model `cloudru_fm/MiniMaxAI/MiniMax-M2.5`, model.limit.context196608/output32000, fixed bundled `@ai-sdk/openai-compatible`, and webfetch/websearch deny.32000 is the approved service generation budget, not claimed provider maximum. Raw config/help/logs were processed only inside the guest; the host receipt contains selected nonsecret fields and byte counts.

Explicit config and XDG config/cache/data/state roots were fresh and empty before invocation. Afterward native cache/state files existed, but no package manifests, node_modules or lockfiles were observed in those roots. Stderr was empty and no network-error code was observed. An initial generic keyword check matched the configuration's `npm` field; the receipt explicitly corrects that false install-attempt interpretation. Background install activity was not independently traced. No cache repair or registry allowance was added.

This closes the narrow question of cold `debug config` acceptance under deny-all, not full model/provider/plugin initialization or app acceptance. Image-wide preinstalled caches were not removed, external-plugin dependency wait was not exercised, and no claim is made that all startup paths are installation-free.

Sandbox `iztqtrldoi2dpx4fosq4u` was killed; direct control lookup returned404. No further sandbox or paid probe followed. Operational scripts are `/tmp/manus-opencode-cold-guest.py` and `/tmp/manus-opencode-cold-probe.mjs`; PostgreSQL/main services were untouched.
