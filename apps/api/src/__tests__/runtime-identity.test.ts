import { describe, expect, it } from 'vitest';
import { runtimeIdentityMatches } from '../services/runtime-admission.js';
import { testProbeSnapshot, testRuntimeAsset, testRuntimeConfig } from './personal-runtime-fixture.js';

const snapshot = testProbeSnapshot('11111111-2222-4333-8444-555555555556', 1,
  '11111111-2222-4333-8444-555555555557');

describe('nonsecret personal Claude runtime identity', () => {
  it('binds readiness to the current observed asset, adapter, parser and model context', () => {
    expect(runtimeIdentityMatches(snapshot, snapshot.modelId, testRuntimeAsset.selector, testRuntimeConfig)).toBe(true);
    for (const changed of [
      { ...snapshot, adapterVersion: 'future-adapter' },
      { ...snapshot, parserVersion: 'future-parser' },
      { ...snapshot, modelMetadataVersion: 'future-metadata' },
      { ...snapshot, contextLength: snapshot.contextLength + 1 },
      { ...snapshot, registryVersion: 'old-template' },
      { ...snapshot, asset: { ...snapshot.asset, operatorAssetRevision: 'old-revision' } },
      { ...snapshot, asset: { ...snapshot.asset, cliVersion: 'old-cli' } },
      { ...snapshot, asset: { ...snapshot.asset, helperSha256: 'b'.repeat(64) } },
    ]) expect(runtimeIdentityMatches(changed, snapshot.modelId, testRuntimeAsset.selector, testRuntimeConfig)).toBe(false);
    expect(runtimeIdentityMatches(snapshot, 'unknown/model', testRuntimeAsset.selector, testRuntimeConfig)).toBe(false);
    expect(runtimeIdentityMatches(snapshot, snapshot.modelId, 'changed-template', testRuntimeConfig)).toBe(false);
    expect(runtimeIdentityMatches(snapshot, snapshot.modelId, testRuntimeAsset.selector, testRuntimeConfig,
      { checkId: snapshot.authorization.checkId, settingsVersion: snapshot.authorization.settingsVersion,
        configurationGeneration: snapshot.authorization.configurationGeneration })).toBe(true);
    expect(runtimeIdentityMatches(snapshot, snapshot.modelId, testRuntimeAsset.selector, testRuntimeConfig,
      { checkId: '11111111-2222-4333-8444-555555555599', settingsVersion: snapshot.authorization.settingsVersion,
        configurationGeneration: snapshot.authorization.configurationGeneration })).toBe(false);
  });
});
