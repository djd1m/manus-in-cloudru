# E2B Embed connection — routing

Task kind: bugfix

Tier M: files 2 (4–10 runtime/config/tests plus docs), domains 2 (configuration/execution), integration 2 (existing E2B Embed variant), breaking 1 (compatible extension), models 1 (none), cross-cutting 2 (connection validation): total 10.
Active steps: 0, 1, 3, 3.5, 5 light, 6, 7, 8. Reference mode. Planner/reviewer Astra; coder Sol by owner instruction. Autonomous work authorized; no additional agents spawned.

| Acid ID | Case |
| --- | --- |
| A1 | Explicit loopback API:4300 and sandbox:4302 without domain must configure and preserve both endpoints. |
| A2 | Domain missing AND proxy missing must fail closed even if SDK has public defaults. |
| A3 | Uppercase/trailing-dot hosted URL/domain, URL credentials and wrong schemes must be rejected. |
| A4 | Configured=true with tunnel down is not live acceptance; template buildId is not silently treated as a tag. |
