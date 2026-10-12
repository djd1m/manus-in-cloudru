import { CLAUDE_ADAPTER_VERSION, CLAUDE_PARSER_VERSION, MODEL_METADATA_VERSION,
  modelContextLength, type ExecutionSnapshot } from '@manusru/shared';
import { helperDigest } from '@manusru/sandbox';
import { registryVersion } from '../services/harness-selection.js';

export const testRuntimeAsset = { identityKind: 'operator-observed-build-v1' as const, expectedTemplateId: 'template',
  expectedBuildId: '00000000-0000-4000-8000-000000000000', selector: 'template:build-00000000-0000-4000-8000-000000000000',
  operatorAssetRevision: 'test', cliVersion: '2.1.296', profileSchemaVersion: 1 as const,
  launcherSha256: 'a'.repeat(64), configuratorSha256: 'b'.repeat(64), helperSha256: helperDigest(), imageDigest: null };
export const testRuntimeConfig = { asset: testRuntimeAsset, maxMs: 120000, reason: null };

export function testProbeSnapshot(checkId: string, settingsVersion: number, configurationGeneration: string,
  modelId = 'MiniMaxAI/MiniMax-M2.5'): Extract<ExecutionSnapshot, { schemaVersion: 4 }> {
  const contextLength = modelContextLength(modelId);
  if (contextLength === null) throw new Error('Test probe requires a known model');
  return { schemaVersion: 4, runtimeId: 'claude', purpose: 'runtime_validation',
    templateReference: testRuntimeAsset.selector, registryVersion: registryVersion(testRuntimeAsset.selector),
    modelId, contextLength, modelMetadataVersion: MODEL_METADATA_VERSION,
    adapterVersion: CLAUDE_ADAPTER_VERSION, parserVersion: CLAUDE_PARSER_VERSION,
    asset: testRuntimeAsset, executionPlan: null, nonce: 'test-only-nonce',
    authorization: { checkId, settingsVersion, configurationGeneration } };
}
