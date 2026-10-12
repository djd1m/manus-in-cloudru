# S3 preparation egress: bounded live differential

Current result after owner-authorized security-group correction: **PASS for one registry URL and pinned npm tarball**, see final section. Earlier failures below remain historical diagnostics.

2026-10-12 [sanitized receipt](../../docs/evidence/preparation-egress-probe.json). **INCONCLUSIVE:** registry metadata was not reachable under either policy. Two fresh sequential pinned Claude sandboxes, no FM/provider/control secrets in guest, no installs, 60-second sandbox TTL, HTTPS GET with 5-second connect and 10-second total limits. Response body discarded, maximum 64 KiB, no redirects followed.

Same public URL for both: `https://registry.npmjs.org/@dzhechkov%2fharness-cli/latest`.

| Network policy | Result |
| --- | --- |
| `allowOut: [8.8.8.8/32, registry.npmjs.org]` | curl 28 timeout, approximately 5057 ms, no HTTP status |
| Current `allowOut: [37.44.197.215/32, 8.8.8.8/32]` | curl 35 TLS-connect-failed, approximately 452 ms, no HTTP status |

Both used explicit `denyOut: [0.0.0.0/0]`, `allowPublicTraffic: false`, and SDK2.46.1. Control API accepted policies and created both sandboxes. Each was killed and subsequent GET returned404. Existing VM, services, global firewall, application configuration and other sandboxes were untouched.

Source reviewer inspected domain rules at source lock `c403dffd`; this functional test does not attest deployed source equivalence. The difference in transport failure does not establish registry allow success or effective deny: an HTTP-success positive control is missing. Neither private-address nor IPv6 isolation was tested. S3 must keep preparation unavailable for registry-requiring recipes until the allowed destination becomes verifiably reachable under an approved policy; these results do not justify widening egress.

## Authorized follow-up: public path differential

[Separate receipt](../../docs/evidence/preparation-egress-path-differential.json): three fresh sequential keyless sandboxes, all cleanup GET404. Same TLS verification, no proxy env, IPv4 `--resolve` pin, connect5s/total10s, no authentication, no redirects, discarded/capped body.

- Public FM endpoint pinned to approved `37.44.197.215`: both hostname-allow and existing exact-CIDR policies reached TLS and HTTP200 in approximately67/45ms. Curl63 only reflects the deliberate body cap; no catalog content was retained or inspected. This establishes transport only.
- Public npm A record resolved once through the host's configured DNS: selected `104.16.3.34`, verified globally routable IPv4. With that single `/32` allowed and **without hostname allow**, registry metadata request still timed out after5s, with no completed TCP handshake/TLS/HTTP.

Therefore deployed domain rules can forward the tested FM hostname; general domain-feature failure is not supported. Registry-specific reachability/path remains unresolved across the earlier domain profile and this exact-IP profile. This is insufficient to enable package installation or claim any private-address/IPv6 boundary. No additional probes, global changes, broader CIDR allowances or infrastructure repairs are implied.


## Fresh post-remedy result: narrow registry/pack PASS

[Enabled receipt](../../docs/evidence/preparation-egress-enabled-probe.json), after the separate [security-group correction](../../docs/evidence/package-egress-security-group.json). The probe itself changed no VM/global rules. Two new keyless sandboxes, sequential, each killed with GET404.

- Registry hostname-allow profile: same metadata URL returned HTTP200 in436ms.
- In that sandbox, `npm pack @dzhechkov/harness-cli@0.8.48 --ignore-scripts --json` completed in4.1s into a fresh temporary directory. No install or package execution. Tarball size1311164 bytes, SHA256 `1268fb0677722bb6a9b415cdedd7a5f66b4879987dd4bd45d8bc5a4215f3114f`; SHA512 matched the existing versions.json integrity pin exactly.
- Existing FM/DNS-only profile: same metadata URL failed before HTTP with curl35 in88ms. Paired with the successful allowed request, this demonstrates the tested registry URL is available under the scoped preparation profile and unavailable under the tested default profile.

These fresh results supersede the earlier connectivity blocker for this exact registry/package case. They do not establish complete dependency installation, package execution, pip/GitHub availability, private-address or IPv6 isolation. S3 preparation still needs its own lifecycle/ownership/security/cleanup implementation and acceptance.
