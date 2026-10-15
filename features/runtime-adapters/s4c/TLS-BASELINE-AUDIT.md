# OpenCode TLS baseline — read-only evidence audit

2026-10-15. Scope: local image/configurator/launcher/probe sources and retained native receipts. No provider/network/sandbox calls, installs, secret values, raw .env reads or TLS changes. Root reports S4c personal attempt2 exit71/UnknownError `unknown certificate verification error`, with endpoint and HTTPstatus unknown and cleanup404. That observation does not identify the failing peer or certificate chain.

**Conclusion:** inspected historical native OpenCode drivers do not explicitly disable TLS or inject a custom CA. Build sources explicitly enable Node verification and use a custom corporate CA only as a build-time secret. Neither sanitized historical receipt proves the complete inherited runtime environment/trust store. There is no established approved runtime CA remedy for the current unidentified endpoint.

## Native success evidence and what its driver passed

- `docs/evidence/runtime-minimax25-native-probe.json`: OpenCode1.18.35 selector `dh2mglhusjqfaestfibe:build-b4af1996-a5ed-4efa-98a5-1989428d6433`, M2.5/context196608, native exit0, exact16-byte artifact, cleanup404. Receipt does not record TLS/CA environment or peer certificates; generic terminalSuccess=false explicitly means that summarizer did not recognize OpenCode terminal schema, not that native execution failed.
- `docs/evidence/runtime-native-event-shapes.json`: same selector/model, exit0, exact10-byte recovery artifact, cleanup404. Retained local driver `/tmp/manus-native-event-shapes.mjs:5` creates the sandbox with an explicit guest env object containing only FM credential/model/context names. Native command uses run-agent with cwd and deadline; no NODE_TLS_REJECT_UNAUTHORIZED, NODE_EXTRA_CA_CERTS, SSL_CERT_FILE, REQUESTS_CA_BUNDLE or verification-disable option is passed. Values of credentials were not read/output.
- Feasibility `agent-images/live-cli.mjs:68–73` and retained `evidence/agent-runtimes/tested-sources/live-cli.mjs:29` explicitly pass FM credential/model/context plus E2B_SKILLS_DIR, with no TLS/CA override. `evidence/agent-runtimes/live-opencode.json` is an earlier M3 success, not the M2.5 application acceptance.

The drivers establish explicit parameters, not every inherited image/process variable. Missing TLS fields in sanitized receipts are not proof of an immutable default trust store. Current files alone cannot retroactively attest all historical process state.

## Image and launcher sources

Inspected both `/Users/dpzhechkov/Documents/2026 AI DEV/e2b-cloudru-feasibility/agent-images` and sibling `e2b-cloudru-feasibility-public/agent-images`, plus this repository's `e2b-template`:

| Source | Concrete TLS behavior |
| --- | --- |
| feasibility `Dockerfile.base:7–17` | Comments identify proxy/corporate CA as build-only; BuildKit mounts `/run/secrets/build_ca`, apt uses explicit CaInfo, system `ca-certificates` is installed. No runtime custom-CA ENV here. |
| `Dockerfile.cli:5–15`, `Dockerfile.ready:6–9` (public equivalents too) | Build RUN mounts CA secret and exports `NODE_TLS_REJECT_UNAUTHORIZED=1`, `NODE_EXTRA_CA_CERTS=/run/secrets/build_ca` for installation. These shell exports are not image ENV; the secret mount is not an installed runtime CA file. |
| `Dockerfile.gateway:8–11`, `Dockerfile.hermes:12`, `Dockerfile.python-tools` | Build-time SSL_CERT_FILE and, for Python tooling, REQUESTS_CA_BUNDLE point at the same secret. This is separate package/bootstrap trust, not evidence OpenCode FM used those variables. |
| `e2b-template/configure.py:26–39` and feasibility/public copies | OpenCode config sets model/fixed FM baseURL and env credential placeholder; returned env supplies OPENCODE_CONFIG. No TLS-disable/custom-CA option found. |
| `e2b-template/run-agent.py:25–34,95` and feasibility/public copies | Copies guest environment, merges generated runtime env and launches native executable. No TLS override added or stripped. Thus inherited image/process TLS state is a remaining observation limit. |

Search of the inspected sources found no `verify=False`, `rejectUnauthorized:false`, CERT_NONE or insecure transport switch in this native OpenCode launch path. This is a bounded source finding, not a claim about every transitive native dependency.

## Earlier host bypass observation must not be conflated with native success

Feasibility `docs/live-run.md:33–42` records an inherited **host** NODE_TLS_REJECT_UNAUTHORIZED=0 during an earlier emergency-stop phase; the surrounding text says no sandbox had been created at that point. It also records subsequent secure readback with=1 and trusted bundle. `scripts/cloud-request.mjs:8,45` and `scripts/bootstrap-proxy.mjs:7` refuse=0; `scripts/resume-watchdog.py:18` explicitly supplies=1 and a configured CA bundle.

This historical operational incident is retained, but it does not demonstrate that the later OpenCode M2.5 sandbox command used a bypass. Conversely, the later receipt is not a complete host-env audit. Do not erase either qualification or blame current TLS failure on this unrelated earlier observation.

## Existing CA references and next boundary

The existing feasibility bootstrap policy names a public corporate trust bundle at `/etc/e2b-bootstrap-ca.pem` for host software/bootstrap operations (`scripts/e2b-compose-bootstrap.sh:12`, `scripts/install-docker-host.sh:11`, `scripts/collect-startup.py:10`); image package builds use `/run/secrets/build_ca`. Those are evidenced trust references, **not an approved instruction to copy a guessed CA into OpenCode runtime**. No new runtime bundle provenance or current failing endpoint/chain was established by this audit.

Retain verified TLS. Identify the actual failing operation/peer through separately authorized bounded diagnostics before deciding whether an existing trusted CA applies. No disabling verification, image rebuild, package/network expansion or additional model call is proposed or performed here.
