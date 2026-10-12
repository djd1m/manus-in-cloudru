import type { E2BSandbox } from './sandbox-manager.js';
import { withinDeadline } from './deadline.js';

const safePaths = 'test ! -L /workspace && test ! -L /artifacts';
const writablePaths = 'test -d /workspace && test -w /workspace && test -d /artifacts && test -w /artifacts';
const repairPaths = 'sudo -n install -d -o "$(id -u)" -g "$(id -g)" -m 700 -- /workspace /artifacts';

export async function ensureWorkspacePaths(sandbox: E2BSandbox, deadlineAt: number): Promise<void> {
  const run = (command: string) => withinDeadline(() => sandbox.commands.run(command,
    { timeoutMs: Math.min(10_000, Math.max(1, deadlineAt - Date.now())) }), deadlineAt);
  if ((await run(safePaths)).exitCode !== 0) throw new Error('Workspace path is unsafe');
  if ((await run(writablePaths)).exitCode === 0) return;
  if ((await run(repairPaths)).exitCode !== 0
    || (await run(safePaths)).exitCode !== 0
    || (await run(writablePaths)).exitCode !== 0) throw new Error('Could not prepare workspace');
}
