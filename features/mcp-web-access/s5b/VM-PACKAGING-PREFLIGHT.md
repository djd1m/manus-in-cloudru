# Hermes S5b: read-only packaging preflight on the existing VM

2026-10-16. One bounded SSH read through the pinned `ru.cloudmanus.e2b-tunnel.plist` identity, host and known-hosts settings. SSH exit 0, stderr empty. The command read only selected file metadata/hashes and ran `docker image inspect` for one exact, previously recorded digest. No image pull/build/run, E2B admission, install, model/provider call, VM or network mutation occurred.

| Existing-VM item | Observation |
| --- | --- |
| `127.0.0.1:5005/agents/hermes-ready@sha256:822b38cec7277f27f9f22e8a28a40ad4cc97643df0711cb5be76fb1a1b2151c0` | Local ordinary-user `docker image inspect` succeeded. Image ID is `sha256:822b38cec7277f27f9f22e8a28a40ad4cc97643df0711cb5be76fb1a1b2151c0`; RepoDigests contain the exact loopback reference and `e2b-agent-hermes-ready@sha256:822b38…`. This confirms local Docker metadata for the recorded **ready parent** only; it does not attest the final E2B patch layer or registry health. |
| `/home/operator/e2b/poc-tests/runtime-patch/configure.py` | Regular, 4,438 bytes, SHA-256 `c5df83e768f5e22b3685f8ceeef13af649ea05ff88fda5f8abf92ead7310640c`; matches the current Hermes operator descriptor. |
| `/home/operator/e2b/poc-tests/runtime-patch/run-agent.py` | Regular, 4,552 bytes, SHA-256 `e86cdb82058c69052589f39473de05af06b0e853cf3c6cedb1880d6c4206babb`; matches the current Hermes operator descriptor. |
| `/home/operator/e2b/poc-tests/runtime-patch/rg` | Regular, 4,566,560 bytes, SHA-256 `a1c942be0be0c5637ac5a080dcad4b05e9fc9d61aef36b119bad86a4c68f2987`. |
| Historical Docker input candidates | `Dockerfile.hermes`, `hermes-source.tar.gz`, and `uv.lock` absent at both `/home/operator/e2b/agent-images/` and `/home/operator/e2b/poc-tests/agent-images/`; both directories themselves are absent. Other locations were not searched. These build inputs need a separately reviewed staging path if the chosen recipe requires them. |

The historical ready-parent digest is linked to base E2B template `gt90dwxaz0q5jx6n8j9x`/build `a8bc2083-26a1-4cc9-94f6-986535178a28` by the original import receipt, then to final qualified selector `1waf6l4nk5uafh51opiy:build-87bfee52-5e86-4300-ad57-00cdf45cdd36` by the patch receipt. The original receipts are `evidence/agent-runtimes/e2b-ready-imports.json` and `evidence/agent-runtimes/e2b-template-patches.json` in the separate `e2b-cloudru-feasibility` research repository; the product [runtime inventory](../../../docs/evidence/runtime-image-inventory-20261012.json) records the selected final build. Today's Docker metadata read did not re-query E2B template metadata.

The separate keyless guest lock probe observed `/opt/hermes/uv.lock` as regular, 1,205,416 bytes, SHA-256 `2bc4db483e9cba927cd7147f9ccbb09635f85bb3f1f36d6e9d51d06b65d1c67e`; lock MCP packages are `mcp` 2.0.0, `httpx2` 2.7.0 and `starlette` 1.3.1, with the `hermes-agent` MCP extra present. Its owned sandbox was deleted and GET returned 404. See [lock receipt](../../../docs/evidence/s5b-hermes-lock16-prerequisite.json). That guest read and this VM read establish available inputs; neither proves an MCP-capable rebuilt image or native handshake.

## Existing build-client path: second read-only SSH pass

2026-10-16. Two further SSH reads using the same pinned LaunchAgent connection, each with a 15-second host bound, exited 0 with empty stderr. `docker ps` was limited to container names and image names: 13 existing containers were running, including `e2b-client-proxy-1`; **no `smoke`/SDK task container was running**. This is a point-in-time Docker listing, not proof that the documented Compose `smoke` service or its key mount is unavailable.

`docker inspect` of only `e2b-client-proxy-1` returned image ID `sha256:905629bf29feb3d65bfb762b5f1cea8e5bda2e9b40a1431c0d637dae8c94c7b1`, NetworkMode `host`, and **no mounts**. It therefore does not provide evidence of a mounted `/run/e2b/team-api-key` or an E2B Template SDK execution context. No `docker exec` or container start was attempted.

The existing `/home/operator/e2b/poc-tests` directory contains immediate names `build-agent-template.mjs`, `patch-agent-templates.mjs`, `agent-templates.json`, `template-status.mjs`, and `runtime-patch`. The first two files are regular:

| VM client file | Bytes | SHA-256 | Qualification |
| --- | ---: | --- | --- |
| `build-agent-template.mjs` | 877 | `0741c28850accd399bf1f3a32ecc091feb34b24ac9c5fd061ce60c3a25c6093d` | A historical build client is staged. Its hash differs from the formatted local `agent-images/build-template.mjs` (`941c75f2…`); its exact current alias validation and SDK binding were **not** read in this pass. The local reference regex accepts aliases of shape `agent-…-20261010`; a new name such as `agent-hermes-mcp-s5b-20261010` would be a new alias under that rule, not a creation-date claim. Verify this VM file's code/identity before using it. |
| `patch-agent-templates.mjs` | 1,548 | `631ced8322b4013fc76c3948ace2740b38e9c34514bf0b024e9c26ec0be3a4b6` | Matches the saved historically tested source hash in the separate research repository's `evidence/agent-runtimes/source-hashes-original-live.json`. No new patch was run. |

The exact immediate paths `/home/operator/e2b/poc-tests/build-template.mjs`, `patch-templates.mjs`, and `bootstrap-proxy.mjs` do not exist; the staged client scripts use the `*-agent-*` names above. Host command lookup found Docker at `/usr/bin/docker` (version `29.9.0`); ordinary operator `PATH` had no `node` executable. Existing historical instructions run SDK scripts in the Compose `smoke` client with `/home/operator/e2b/poc-tests` mounted at `/app/poc`, but this pass did not inspect its non-running service or credential mount. A future reviewed build must bind the actual client code, build inputs, credentials and bounds before any container/image/template operation.
