# Existing E2B template workspace compatibility

Task kind: bugfix

Tier S: files 2 (five runtime/test/doc files), domains 2 (sandbox lifecycle and SDK adapter), integrations 1 (existing), breaking 1, models 1, cross-cutting 1: total 8. Steps 0,1,6,7,8. No new module/export/CLI names: extend the existing lifecycle before prompt writes. Native template paths and CLI user stay unchanged.

| Acid ID | Case |
| --- | --- |
| A1 | Both fixed directories are already writable: no privileged fallback. |
| A2 | Missing/root-owned directories: bounded sudo-n install then successful permission check before prompt/CLI. |
| A3 | Existing symlink, denied sudo or failed permission recheck: no CLI; sandbox cleanup still runs. |
