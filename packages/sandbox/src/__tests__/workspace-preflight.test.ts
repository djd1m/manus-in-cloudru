import { describe, expect, it, vi } from 'vitest';
import { ensureWorkspacePaths } from '../workspace-preflight.js';
import type { E2BSandbox } from '../sandbox-manager.js';

function guest(exitCodes: number[]) {
  const run = vi.fn(async (_command: string, _options?: { timeoutMs: number }) => ({ exitCode: exitCodes.shift() ?? 0, stdout: '', stderr: '' }));
  return { sandbox: { commands: { run } } as unknown as E2BSandbox, run };
}

describe('shared guest workspace preflight', () => {
  it('repairs root-owned paths then rechecks symlinks and write access', async () => {
    const { sandbox, run } = guest([0, 1, 0, 0, 0]);
    await ensureWorkspacePaths(sandbox, Date.now() + 5000);
    expect(run.mock.calls.map(([command]) => command)).toEqual([
      'test ! -L /workspace && test ! -L /artifacts',
      'test -d /workspace && test -w /workspace && test -d /artifacts && test -w /artifacts',
      'sudo -n install -d -o "$(id -u)" -g "$(id -g)" -m 700 -- /workspace /artifacts',
      'test ! -L /workspace && test ! -L /artifacts',
      'test -d /workspace && test -w /workspace && test -d /artifacts && test -w /artifacts',
    ]);
  });
  it('refuses unsafe paths before privileged repair', async () => {
    const { sandbox, run } = guest([1]);
    await expect(ensureWorkspacePaths(sandbox, Date.now() + 5000)).rejects.toThrow('unsafe');
    expect(run).toHaveBeenCalledOnce();
  });
  it.each([[0, 1, 1], [0, 1, 0, 1], [0, 1, 0, 0, 1]])('refuses failed repair or recheck: %j', async (...codes) => {
    const { sandbox } = guest(codes);
    await expect(ensureWorkspacePaths(sandbox, Date.now() + 5000)).rejects.toThrow('Could not prepare workspace');
  });
  it('does not start SDK commands after the fixed deadline', async () => {
    const { sandbox, run } = guest([]);
    await expect(ensureWorkspacePaths(sandbox, Date.now() - 1)).rejects.toThrow('deadline');
    expect(run).not.toHaveBeenCalled();
  });
});
