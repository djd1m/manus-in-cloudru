# Existing lifecycle seam

Modify SandboxManager.createAndExecute workspace preparation only. Use existing commands API to check non-symlink directories/writability; a bounded sudo-n install command targets exactly /workspace and /artifacts when necessary, followed by the same check. Do not run agent with sudo, use recursive ownership changes, alter template images/Cloud VM or introduce new paths/API settings.

Existing e2b-factory commands.run adapts exactly `error instanceof CommandExitError` from the installed SDK to the declared E2BSandbox command result using its stdout/stderr/exitCode getters. Other errors are rethrown. This preserves the existing result-based manager contract and makes the conditional permission probe work with live SDK behavior.
