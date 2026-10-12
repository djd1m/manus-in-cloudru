# PATH handoff boundary — keyless source and live diagnosis

2026-10-12 [receipt](../../docs/evidence/s3-path-handoff-layer-probe.json). One fresh pinned Claude image, no FM credential read or external egress, cleanupGET404.

Installed E2B SDK2.46.1 `node_modules/e2b/dist/index.mjs` lines4457–4464 constructs every commands.run process as `/bin/bash -l -c <command>`, supplying opts.envs **before** that login shell. On this image:

| Probe | Own-bin PATH preserved / wrapper found | Ordinary variable / cwd |
| --- | --- | --- |
| SDK envs PATH then direct Python command | false / false | both preserved |
| Trusted Python restores supplied env after SDK login, starts direct Python | true / true | both preserved |
| Restored env then bash -c | true / true | both preserved |
| Restored env then bash -lc | false / false | both preserved |

The earliest proven loss occurs before the requested Python command, at the SDK login-shell boundary. No Claude/provider call was needed; it is incorrect to assign the observed loss specifically to Claude Bash startup. The later nested-login case shows that an additional login shell can reset PATH again, but no native Claude-shell claim follows from it.

Smallest grounded correction direction: the existing trusted task launcher should restore the validated nonsecret handoff environment **after** SDK's outer login shell and directly exec run-agent/CLI. Keep provider secrets supplied through the existing protected per-command environment, never interpolate them into script/argv/handoff files. Parse a bounded structured handoff as data, validate current rules, restore nonsecret fields in a managed process and preserve protected values from trusted state. Do not source arbitrary shell text or guess a Claude-specific env/SessionStart hook. Reuse existing handoff/launcher logic and verify known protected override refusal remains intact.

The post-login restoration comparison passed keylessly. Production implementation and fresh live L3 acceptance remain root/Autopilot gates. Artifact extra-newline behavior is a separate explicit-copy fixture issue; do not normalize a failed artifact.
