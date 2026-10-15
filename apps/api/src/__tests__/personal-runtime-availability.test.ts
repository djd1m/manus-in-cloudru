import { describe, expect, it } from 'vitest';
import { helperDigest } from '@manusru/sandbox';
import { personalRuntimeAssetAvailability } from '../routes/personal-runtime.js';

const asset = { identityKind: 'operator-observed-build-v1' as const, expectedTemplateId: 'template',
  expectedBuildId: '00000000-0000-4000-8000-000000000000', selector: 'template:build',
  operatorAssetRevision: 'fixture', cliVersion: '2.1.296', profileSchemaVersion: 1 as const,
  launcherSha256: 'a'.repeat(64), configuratorSha256: 'b'.repeat(64), helperSha256: helperDigest(), imageDigest: null };

describe('personal runtime asset availability', () => {
  it('requires a matching observed asset even with live E2B configured', () => {
    expect(personalRuntimeAssetAvailability(true, { asset: null, maxMs: 120000, reason: 'Операторский asset не обнаружен' }, asset.selector))
      .toEqual({ available: false, reason: 'Операторский asset не обнаружен' });
    expect(personalRuntimeAssetAvailability(true, { asset: { ...asset, helperSha256: 'b'.repeat(64) }, maxMs: 120000, reason: null }, asset.selector))
      .toMatchObject({ available: false });
    expect(personalRuntimeAssetAvailability(true, { asset, maxMs: 120000, reason: null }, asset.selector))
      .toEqual({ available: true, reason: null });
    expect(personalRuntimeAssetAvailability(true, { asset: null, maxMs: 120000, reason: null }, asset.selector, 'opencode'))
      .toEqual({ available: false, reason: 'Наблюдаемая сборка OpenCode недоступна' });
  });
});
