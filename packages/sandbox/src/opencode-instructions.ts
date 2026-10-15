import type { E2BSandbox } from './sandbox-manager.js';
import { withinDeadline } from './deadline.js';
import { shellQuote } from './harness-source-staging.js';

export function openCodeInstructionCheckCommand(instructionPath: string): string {
  const path = shellQuote(instructionPath);
  return `if test -e ${path} || test -L ${path}; then test -f ${path} && test ! -L ${path} && test "$(stat -c %s ${path})" -le 20000; else exit 2; fi`;
}

/** Preparation validation and fresh task dispatch use the same cwd AGENTS.md boundary. */
export async function inspectOpenCodeInstructions(sandbox: E2BSandbox, cwd: string, deadlineAt: number): Promise<string> {
  if ((cwd !== '/workspace' && !cwd.startsWith('/workspace/')) ||
    cwd.split('/').some((part, index) => index > 0 && (!part || part === '.' || part === '..')))
    throw new Error('Invalid OpenCode cwd');
  const path = `${cwd}/AGENTS.md`;
  const check = await withinDeadline(() => sandbox.commands.run(openCodeInstructionCheckCommand(path),
    { timeoutMs: Math.max(1, deadlineAt - Date.now()) }), deadlineAt);
  if (check.exitCode === 2) return '';
  if (check.exitCode !== 0) throw new Error('Unsafe OpenCode instructions');
  const prior = await withinDeadline(() => sandbox.files.read(path), deadlineAt);
  if (Buffer.byteLength(prior) > 20000) throw new Error('Unsafe OpenCode instructions');
  return prior;
}
