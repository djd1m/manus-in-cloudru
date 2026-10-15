# Keyless strict-TLS diagnostic

One fresh pinned OpenCode sandbox, TTL90s, existing allowlist FM37.44.197.215/32 + DNS8.8.8.8/32 with deny-all/publicfalse. DNS returned only37.44.197.215. No provider credentials were read/injected, no HTTP/model call, package install, CA injection or TLS bypass occurred.

OpenSSL3.0.22 used explicit system `/etc/ssl/certs/ca-certificates.crt`, hostname verification, SNI and `-verify_return_error`. The handshake exited0 with verify return code0(ok). Peer subject `*.api.cloud.ru`, issuer GlobalSign RSA OV SSL CA2018, validity Nov27 2025–Dec29 2026. Guest UTC clock was2026-10-15. The receipt records public certificate fingerprint and system CA hash. Chosen CA/proxy environment names were absent; no TLS verification disabling value was present.

Observed OpenCode1.18.35 executable SHA-256 `77b2cfe4b97df6f15c3673b22100b9f79c711f25ecb9bf513bb82526b15d24fa`; Node24.21.0. This is a standalone OpenSSL/system-trust result, not a native OpenCode embedded-fetch test. No verified keyless native fetch seam was used. It shows that this system client can validate the approved FM endpoint, not that the failed native connection was the same endpoint or used the same trust store. The personal-check error remains unresolved; an invalid FM certificate cannot be inferred from it.

Sandbox `iiayfkc972ftmwkst3lmb` killed; direct GET404 confirmed. Receipt: `docs/evidence/s4c-keyless-tls-diagnostic.json`. No further probe or personal retry followed.
