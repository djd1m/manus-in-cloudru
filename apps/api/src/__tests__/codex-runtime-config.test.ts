import { describe, expect, it } from 'vitest';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadRuntimeConfigs } from '../services/runtime-configs.js';
import { getRuntimeDescriptor } from '../services/runtime-registry.js';

const asset = (selector: string) => ({ identityKind: 'operator-observed-build-v1', expectedTemplateId: selector.split(':')[0],
  expectedBuildId: '00000000-0000-4000-8000-000000000001', selector, operatorAssetRevision: 'test', cliVersion: '0.162.1',
  profileSchemaVersion: 1, launcherSha256: 'a'.repeat(64), configuratorSha256: 'b'.repeat(64), helperSha256: 'c'.repeat(64), imageDigest: null });
describe('fixed runtime configuration', () => {
  it('does not disable Claude when the optional Codex asset is missing', () => {
    const dir = mkdtempSync(join(tmpdir(), 's4b-config-'));
    try {
      const claude = join(dir, 'claude.json');
      writeFileSync(claude, JSON.stringify(asset('template:build-00000000-0000-4000-8000-000000000001')));
      const configs = loadRuntimeConfigs({ HARNESS_RUNTIME_ASSET_FILE: claude });
      expect(configs.claude.asset?.selector).toContain('template:');
      expect(configs.codex.asset).toBeNull();
      expect(getRuntimeDescriptor('codex').nativeId).toBe('codex');
      expect(getRuntimeDescriptor('codex').adapterVersion).toBe('s4b-codex-shell-v2');
      expect(getRuntimeDescriptor('opencode').nativeId).toBe('opencode');
      expect(getRuntimeDescriptor('hermes').nativeId).toBe('hermes');
      expect(configs.hermes.asset).toBeNull();
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
  it('parses the two bounded assets independently', () => {
    const dir = mkdtempSync(join(tmpdir(), 's4b-config-'));
    try {
      const claude = join(dir, 'claude.json'); const codex = join(dir, 'codex.json');
      writeFileSync(claude, JSON.stringify(asset('claude:build-00000000-0000-4000-8000-000000000001')));
      writeFileSync(codex, JSON.stringify(asset('codex:build-00000000-0000-4000-8000-000000000001')));
      const configs = loadRuntimeConfigs({ HARNESS_RUNTIME_ASSET_FILE: claude, HARNESS_CODEX_RUNTIME_ASSET_FILE: codex });
      expect(configs.claude.asset?.selector).toContain('claude:');
      expect(configs.codex.asset?.selector).toContain('codex:');
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
  it('keeps Hermes unavailable without its own operator asset and accepts the observed literal when configured', () => {
    const dir = mkdtempSync(join(tmpdir(), 's4d-config-'));
    try {
      const hermes = join(dir, 'hermes.json');
      writeFileSync(hermes, JSON.stringify({ ...asset('hermes:build-00000000-0000-4000-8000-000000000001'),
        cliVersion: 'Hermes Agent vunknown (2026.9.24)' }));
      const configs = loadRuntimeConfigs({ HARNESS_HERMES_RUNTIME_ASSET_FILE: hermes });
      expect(configs.hermes.asset?.cliVersion).toBe('Hermes Agent vunknown (2026.9.24)');
      expect(configs.claude.asset).toBeNull();
      expect(configs.codex.asset).toBeNull();
      expect(configs.opencode.asset).toBeNull();
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
});
