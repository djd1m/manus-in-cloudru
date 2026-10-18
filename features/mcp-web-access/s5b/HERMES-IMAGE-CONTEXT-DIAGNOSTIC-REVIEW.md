# Independent review: read-only image-context diagnostic

2026-10-18, Astra. **Scoped SOURCE GO for one root-bound read-only diagnostic.** No Docker mutation, E2B/provider or remote action by reviewer.

Exact SHA256: diag74d2dedf224049a7d754a992031e6fb0b6886dfc3aa8698b2122eaa6d017b28b; remote4d3635b3ca16b5621ab2722266a84a7656fc5026b1218c9bdbfb8cf0c6b8dc6a; package1bee1f588884b120d9c29559b044ac146f7b17fb417e5a692576f3eab6620b86; bindingf0dc648eca2b482ae30b2f5ec800310cc0f55cee848e8fdf7d4d3ceec31992c2. Independent five-test offline suite PASS. Receipt absent, exact output path and reviewed-package binding match, GO flagsfalse.

Source allowlist permits only six fixed operations: split immutable image ID/digests, volumes, size, Docker version, create --help, and random nonexistent-ID inspect. No actual create/start/exec/cp/rm/pull/build is reachable through the allowlisted commands. Public Docker executable identity and context override-presence booleans are separately projected; no env/config/credential contents or arbitrary stdout/stderr persist. Pinned r3 SSH helper is hash-checked before import and main is not executed by import. Commands are bounded and do not spawn after the remote deadline; host bounds SSH execution.

Diagnostic output is observational, not an execution gate: READ_ONLY_CONTEXT_RECORDED/exit0 can include incomplete or mismatched fields. Before considering r4, root must independently require all six stages with successful classifications, exact image/digest/size/no-volume booleans, expected server version/create flags, approved public executable identity and expected no-override context. Any discrepancy/UNKNOWN stops; no generic exit0 shortcut. Root's earlier split-template findings remain separate evidence and cannot identify the old r3 historical stage retroactively.

No blocking source issue found for read-only scope. Only this note written; dz recall consulted.
