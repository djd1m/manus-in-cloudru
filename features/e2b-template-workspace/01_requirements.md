# Requirements

- AC-501: Prepare only /workspace and /artifacts in the newly created sandbox; retain the default non-root CLI user and unchanged artifact paths.
- AC-502: If fixed paths are absent or unwritable, use noninteractive sudo only for install -d with current uid/gid and mode700; verify the result. Already writable paths skip sudo. Reject symlink paths before fallback.
- AC-503: SDK CommandExitError is normalized at the existing factory boundary into its stdout/stderr/exitCode result; generic transport exceptions propagate. Failed preparation/recheck stops before prompt or CLI execution with a safe error and destroys only that task’s sandbox. No FM/control credentials occur in preparation commands/logs.

Observed root live preflight: actual template contains run-agent and non-root user, sudo-n available, but /workspace and /artifacts are not writable. Transport create/commands/files/kill passed separately. This fix does not prove FM task completion.

Source-reviewed SDK fact: e2b2.46.1 CommandHandle.wait throws exported CommandExitError on nonzero exit; probes cannot depend on a returned exitCode until this adapter normalization exists. No broad catch/default is permitted.
