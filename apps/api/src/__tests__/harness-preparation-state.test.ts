import { describe, expect, it } from 'vitest';
import { preparationFingerprint } from '../services/harness-preparation-state.js';
import type { RuntimeAsset } from '@manusru/shared';
const asset: RuntimeAsset = { identityKind: 'operator-observed-build-v1', expectedTemplateId: 'template',
  expectedBuildId: '00000000-0000-4000-8000-000000000000', selector: 'template:build-00000000-0000-4000-8000-000000000000',
  operatorAssetRevision: 'r1', cliVersion: '2.1.296', profileSchemaVersion: 1,
  launcherSha256: 'a'.repeat(64), configuratorSha256: 'b'.repeat(64), helperSha256: 'c'.repeat(64), imageDigest: null };
const recipe = { schemaVersion: 1 as const, steps: ['echo hello'], cwd: '/workspace', timeoutMs: 300000 };
const base = { harnessId: 'harness', recipe, sourceDigest: 'source', entries: ['SKILL.md'], asset, modelId: 'model' };
describe('preparation fingerprint', () => {
  it('ignores labels and overlays because they are not executable inputs', () => {
    expect(preparationFingerprint(base)).toBe(preparationFingerprint({ ...base }));
  });
  it('stales on source, recipe, asset revision and model changes', () => {
    const original = preparationFingerprint(base);
    expect(preparationFingerprint({ ...base, sourceDigest: 'other' })).not.toBe(original);
    expect(preparationFingerprint({ ...base, recipe: { ...recipe, steps: ['echo changed'] } })).not.toBe(original);
    expect(preparationFingerprint({ ...base, asset: { ...asset, operatorAssetRevision: 'r2' } })).not.toBe(original);
    expect(preparationFingerprint({ ...base, modelId: 'different' })).not.toBe(original);
  });
});
