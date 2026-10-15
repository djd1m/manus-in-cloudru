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
  it('observes the pinned OpenCode marker, helper files and CLI version', async () => {
    const opencode = { ...asset, expectedTemplateId: 'opencode-template',
      selector: 'opencode-template:build-00000000-0000-4000-8000-000000000000', cliVersion: '1.18.35' };
    const nativeControl = { getTags: vi.fn(async () => [{ tag: 'build-' + opencode.expectedBuildId, buildId: opencode.expectedBuildId }]),
      getBuildStatus: vi.fn(async () => ({ templateID: opencode.expectedTemplateId, buildID: opencode.expectedBuildId, status: 'ready' })) };
    const sandbox = { getInfo: vi.fn(async () => ({ templateId: opencode.expectedTemplateId })),
      commands: { run: vi.fn(async (command: string) => {
        expect(command).toContain('opencode --version');
        expect(command).toContain('= opencode');
        return { stdout: `${opencode.launcherSha256}  /opt/e2b-agent/run-agent.py\n${opencode.configuratorSha256}  /opt/e2b-agent/configure.py\n1.18.35\n`, stderr: '', exitCode: 0 };
      }) }, files: { write: vi.fn(), read: vi.fn() }, kill: vi.fn() };
    await expect(observeGuest(opencode, sandbox as never, nativeControl, undefined, 'opencode')).resolves.toBeUndefined();
  });
  it('uses the full observed Hermes version line, including unknown provenance', async () => {
    const hermes = { ...asset, expectedTemplateId: 'hermes-template',
      selector: 'hermes-template:build-00000000-0000-4000-8000-000000000000',
      cliVersion: 'Hermes Agent vunknown (2026.9.24)' };
    const nativeControl = { getTags: vi.fn(async () => [{ tag: 'build-' + hermes.expectedBuildId, buildId: hermes.expectedBuildId }]),
      getBuildStatus: vi.fn(async () => ({ templateID: hermes.expectedTemplateId, buildID: hermes.expectedBuildId, status: 'ready' })) };
    const guest = (line: string) => ({ getInfo: vi.fn(async () => ({ templateId: hermes.expectedTemplateId })),
      commands: { run: vi.fn(async (command: string) => { expect(command).toContain('hermes --version');
        return { stdout: `${hermes.launcherSha256}  /opt/e2b-agent/run-agent.py\n${hermes.configuratorSha256}  /opt/e2b-agent/configure.py\n${line}\n`, stderr: '', exitCode: 0 }; }) },
      files: { write: vi.fn(), read: vi.fn() }, kill: vi.fn() });
    await expect(observeGuest(hermes, guest(hermes.cliVersion) as never, nativeControl, undefined, 'hermes')).resolves.toBeUndefined();
    await expect(observeGuest(hermes, guest('vunknown') as never, nativeControl, undefined, 'hermes')).rejects.toThrow('changed');
  });
});
