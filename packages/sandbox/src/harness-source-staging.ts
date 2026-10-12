import type { E2BSandbox } from './sandbox-manager.js';
import type { TaskInput } from '@manusru/shared';
import { executionPlanOf } from '@manusru/shared';
import { SandboxError } from './sandbox-error.js';
import { withinDeadline } from './deadline.js';

function validPath(path: string) {
  return path.length > 0 && Buffer.byteLength(path) <= 512 && !path.startsWith('/') && !/[\\\u0000-\u001f\u007f]/u.test(path)
    && !/^[A-Za-z]:/.test(path) && path.split('/').every((p) => p && p !== '.' && p !== '..');
}
function shellQuote(value: string) { return "'" + value.replaceAll("'", "'\\''") + "'"; }
export async function stageHarnessSource(sandbox: E2BSandbox, task: TaskInput) {
  const source = task.harnessSource;
  if (!source) return;
  const snapshot = executionPlanOf(task.executionSnapshot);
  if (!snapshot || (snapshot.schemaVersion !== 2 && snapshot.schemaVersion !== 3) || (snapshot.schemaVersion === 2 && snapshot.eligibility !== 'passive') || snapshot.harnessRevisionId !== source.revisionId) throw new SandboxError('Invalid source binding', 'STREAM_ERROR', task.taskId);
  const expectedEntries = snapshot.schemaVersion === 2 ? snapshot.selectedSourceEntries : snapshot.sourceBinding?.selectedSourceEntries;
  if (!expectedEntries || JSON.stringify(expectedEntries) !== JSON.stringify(source.entries)) throw new SandboxError('Invalid selected source entries', 'STREAM_ERROR', task.taskId);
  if (!source.files.length || source.files.length > 200 || source.files.some((f) => !validPath(f.path) || f.bytes.length > 256 * 1024)
    || source.entries.some((entry) => !validPath(entry) || !source.files.some((file) => file.path === entry))) throw new SandboxError('Invalid source files', 'STREAM_ERROR', task.taskId);
  await stageSelectedSource(sandbox, source, task.deadlineAt);
}

export async function stageSelectedSource(sandbox: E2BSandbox, source: { revisionId: string; entries: string[]; files: Array<{ path: string; bytes: Buffer }> }, deadlineAt?: number) {
  if (!/^[0-9a-f-]{36}$/.test(source.revisionId) || !source.files.length || source.files.length > 200 || source.files.some((file) => !validPath(file.path) || file.bytes.length > 256 * 1024)) throw new Error('Invalid selected source');
  const options = () => deadlineAt ? { timeoutMs: Math.max(1, deadlineAt - Date.now()) } : undefined;
  const run = (command: string) => {
    return deadlineAt ? withinDeadline(() => sandbox.commands.run(command, options()), deadlineAt) : sandbox.commands.run(command, options());
  };
  const root = `/workspace/.manus/harness/${source.revisionId}/source`;
  const folders = new Set<string>([`/workspace/.manus/harness/${source.revisionId}`, root]);
  for (const file of source.files) {
    const parts = file.path.split('/');
    for (let i = 1; i < parts.length; i++) folders.add(`${root}/${parts.slice(0,i).join('/')}`);
  }
  // The root is server-selected, never derived from archive content. A fresh
  // private sandbox has no .manus tree; fail if an unexpected path exists.
  const initial = await run('test ! -e /workspace/.manus && mkdir -m 700 /workspace/.manus && mkdir -m 700 /workspace/.manus/harness');
  if (initial.exitCode !== 0) throw new SandboxError('Could not prepare source root', 'STREAM_ERROR');
  for (const dir of [...folders].sort((a,b) => a.length - b.length)) {
    if ((await run(`mkdir -m 700 ${shellQuote(dir)}`)).exitCode !== 0) throw new SandboxError('Could not stage source', 'STREAM_ERROR');
  }
  for (const file of source.files) {
    if (deadlineAt) await withinDeadline(() => sandbox.files.write(`${root}/${file.path}`, file.bytes), deadlineAt);
    else await sandbox.files.write(`${root}/${file.path}`, file.bytes);
  }
}
