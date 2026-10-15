import { describe, expect, it } from 'vitest';
import { stageHarnessSource } from '../harness-source-staging.js';
import { generateClaudeMd } from '../claude-md-generator.js';
import type { TaskInput } from '@manusru/shared';

const revisionId = 'd8bd5404-770f-461c-940e-3d84a184f14f';
const task: TaskInput = {
  taskId: '99bf6f69-b89e-4070-9e0b-0c9656ff871b', text: 'Prepare a document', files: [], template: null,
  executionSnapshot: { schemaVersion: 2, runtimeId: 'claude', adapterVersion: 's2-source-bridge', runtimeVersion: null,
    templateReference: 'alias', registryVersion: 'digest', templateIdentityKind: 'alias', imageDigest: null,
    harnessId: '76b8566f-8e36-4cf0-92a4-df34c221faad', harnessName: 'Source', harnessRevisionId: revisionId,
    instructionDigest: 'overlay', instructions: 'extra', preparationFingerprint: 'digest', modelId: 'model',
    sourceId: '6220279e-8658-4784-9f40-4009d4fbb031', contentDigest: 'a'.repeat(64), sourceKind: 'upload', resolvedCommit: null,
    selectedSourceEntries: ['SKILL.md'], format: 'archive', eligibility: 'passive' },
  harnessSource: { revisionId, entries: ['SKILL.md'], files: [
    { path: 'SKILL.md', bytes: Buffer.from('Read references/notes.md') },
    { path: 'references/notes.md', bytes: Buffer.from('fixture-marker-2') },
  ] },
};
describe('source staging', () => {
  it('writes the exact tree beneath a server-selected root and points context at it', async () => {
    const written = new Map<string, Buffer | string>();
    const commands: string[] = [];
    const sandbox = { files: { write: async (path: string, value: Buffer | string) => { written.set(path,value); }, read: async () => '' },
      commands: { run: async (command: string) => { commands.push(command); return { stdout: '', stderr: '', exitCode: 0 }; } }, kill: async () => {} };
    await stageHarnessSource(sandbox, task);
    expect(commands.findIndex((c) => c.includes(`/${revisionId}'`))).toBeLessThan(commands.findIndex((c) => c.includes(`/${revisionId}/source'`)));
    expect(written.get(`/workspace/.manus/harness/${revisionId}/source/references/notes.md`)).toEqual(Buffer.from('fixture-marker-2'));
    const context = generateClaudeMd(task, 60000);
    expect(context).toContain(`/workspace/.manus/harness/${revisionId}/source/SKILL.md`);
    expect(context).toContain('от расположения выбранного файла');
    expect(context).toContain('extra');
  });
  it('refuses traversal at the staging boundary', async () => {
    const sandbox = { files: { write: async () => {}, read: async () => '' }, commands: { run: async () => ({ stdout: '', stderr: '', exitCode: 0 }) }, kill: async () => {} };
    await expect(stageHarnessSource(sandbox, { ...task, harnessSource: { ...task.harnessSource!, files: [{ path: '../CLAUDE.md', bytes: Buffer.from('bad') }] } })).rejects.toThrow();
  });
});
