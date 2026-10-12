# E2B Embed transport evidence — source inspection only

Inspected public source: e2b-cloudru-feasibility-public, upstream/e2b/embed/compose/README.md Ports (SSH -L forwards), compose.yaml SDK exports, and installed e2b2.46.1 ConnectionConfig/createSandbox. Explicit sandboxUrl overrides default data-plane host construction. API and proxy must both traverse the protected route. Existing app config/factory omits this option.

Private companion docs read without credential files: docs/reproduction.md, network-boundary.md, authentication.md, rerun-2026-10-10.md and historical live-run.md. SSH uses operator with workstation private key and pinned known_hosts. Network boundary says SSH22 accepts only admin /32. Rerun records a changed admin /32 relative to the first run; therefore current egress-vs-SG mismatch is a plausible timeout cause, not a verified current diagnosis. Current SG readback is root-owned. No documented bastion/VPN/ProxyJump alternative was found in those sources.

Public Compose recommends tunnel rather than public exposure. For this workspace choose available loopback ports (example4300→3000,4302→3002), not occupied3000. Dashboard3001/build-upload5008 forwards are needed only for their separate tools. Historical console recovery was a mutation workflow, not an implicit approved substitute for current SSH.

No .env.local, private sdk.env or raw credentials were read. Historical keys/PIDs/inspector ports are not current configuration. No live status is established by this inspection. A source manifest buildId is distinct from a verified template tag and from runtime build attestation.
