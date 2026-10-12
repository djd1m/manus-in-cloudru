import { describe, expect, it, vi } from 'vitest';
import { observeAssetControl, observeGuest } from '../services/e2b-asset-observer.js';
import type { RuntimeAsset } from '@manusru/shared';
const asset: RuntimeAsset = { identityKind: 'operator-observed-build-v1', expectedTemplateId: 'template',
  expectedBuildId: '00000000-0000-4000-8000-000000000000', selector: 'template:build-00000000-0000-4000-8000-000000000000',
  operatorAssetRevision: 'r1', cliVersion: '2.1.296', profileSchemaVersion: 1,
  launcherSha256: 'a'.repeat(64), configuratorSha256: 'b'.repeat(64), helperSha256: 'c'.repeat(64), imageDigest: null };
const control = { getTags: vi.fn(async () => [{ tag: 'build-' + asset.expectedBuildId, buildId: asset.expectedBuildId }]),
  getBuildStatus: vi.fn(async () => ({ templateID: 'template', buildID: asset.expectedBuildId, status: 'ready' })) };
describe('observed asset identity', () => {
  it('rejects tag drift before guest commands', async () => {
    const drift = { getTags: vi.fn(async () => [{ tag: 'build-' + asset.expectedBuildId, buildId: 'other' }]), getBuildStatus: control.getBuildStatus };
    await expect(observeAssetControl(asset, drift)).rejects.toThrow('changed');
  });
  it('rejects guest file drift', async () => {
    const sandbox = { getInfo: vi.fn(async () => ({ templateId: 'template' })),
      commands: { run: vi.fn(async () => ({ stdout: 'wrong  /opt/e2b-agent/run-agent.py\n' + asset.configuratorSha256 + '  /opt/e2b-agent/configure.py\n2.1.296 (Claude Code)', stderr: '', exitCode: 0 })) },
      files: { write: vi.fn(), read: vi.fn() }, kill: vi.fn() };
    await expect(observeGuest(asset, sandbox as never, control)).rejects.toThrow('changed');
  });
});
