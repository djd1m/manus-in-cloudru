import type { E2BSandbox } from './sandbox-manager.js';
import type { TaskInput } from '@manusru/shared';
import { SandboxError } from './sandbox-error.js';

function validPath(path: string) {
  return path.length > 0 && Buffer.byteLength(path) <= 512 && !path.startsWith('/') && !/[\\\u0000-\u001f\u007f]/u.test(path)
    && !/^[A-Za-z]:/.test(path) && path.split('/').every((p) => p && p !== '.' && p !== '..');
}
function shellQuote(value: string) { return "'" + value.replaceAll("'", "'\\''") + "'"; }
export async function stageHarnessSource(sandbox: E2BSandbox, task: TaskInput) {
  const source = task.harnessSource;
  if (!source) return;
  const snapshot = task.executionSnapshot;
  if (!snapshot || snapshot.schemaVersion !== 2 || snapshot.eligibility !== 'passive' || snapshot.harnessRevisionId !== source.revisionId) throw new SandboxError('Invalid source binding', 'STREAM_ERROR', task.taskId);
  if (!source.files.length || source.files.length > 200 || source.files.some((f) => !validPath(f.path) || f.bytes.length > 256 * 1024)
    || source.entries.some((entry) => !validPath(entry) || !source.files.some((file) => file.path === entry))) throw new SandboxError('Invalid source files', 'STREAM_ERROR', task.taskId);
  const root = `/workspace/.manus/harness/${source.revisionId}/source`;
  const folders = new Set<string>([`/workspace/.manus/harness/${source.revisionId}`, root]);
  for (const file of source.files) {
    const parts = file.path.split('/');
    for (let i = 1; i < parts.length; i++) folders.add(`${root}/${parts.slice(0,i).join('/')}`);
  }
  // The root is server-selected, never derived from archive content. A fresh
  // private sandbox has no .manus tree; fail if an unexpected path exists.
  const initial = await sandbox.commands.run('test ! -e /workspace/.manus && mkdir -m 700 /workspace/.manus && mkdir -m 700 /workspace/.manus/harness');
  if (initial.exitCode !== 0) throw new SandboxError('Could not prepare source root', 'STREAM_ERROR', task.taskId);
  for (const dir of [...folders].sort((a,b) => a.length - b.length)) {
    if ((await sandbox.commands.run(`mkdir -m 700 ${shellQuote(dir)}`)).exitCode !== 0) throw new SandboxError('Could not stage source', 'STREAM_ERROR', task.taskId);
  }
  for (const file of source.files) await sandbox.files.write(`${root}/${file.path}`, file.bytes);
}
