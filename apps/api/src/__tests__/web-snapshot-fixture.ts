import { CLAUDE_ADAPTER_VERSION, CLAUDE_PARSER_VERSION, HERMES_ADAPTER_VERSION, HERMES_PARSER_VERSION,
  MODEL_METADATA_VERSION, OPENCODE_ADAPTER_VERSION, OPENCODE_PARSER_VERSION, OPENCODE_OUTPUT_TOKEN_BUDGET,
  type TaskWebBinding } from '@manusru/shared';
import { randomUUID } from 'node:crypto';
import { testRuntimeAsset } from './personal-runtime-fixture.js';

export function webSnapshot(runtimeId: 'claude' | 'codex' | 'opencode' | 'hermes', web: TaskWebBinding) {
  const common = { purpose: 'user' as const, templateReference: testRuntimeAsset.selector, registryVersion: 'test',
    modelId: 'MiniMaxAI/MiniMax-M2.5', contextLength: 196608, modelMetadataVersion: MODEL_METADATA_VERSION,
    authorization: { checkId: randomUUID(), settingsVersion: 1, configurationGeneration: randomUUID() },
    asset: testRuntimeAsset, web };
  const material = { harnessId: randomUUID(), harnessName: 'Fixture', harnessRevisionId: randomUUID(),
    instructionDigest: 'a'.repeat(64), instructions: 'Fixture', sourceBinding: null, recipe: null,
    preparationFingerprint: null, preparationValidationId: null, preparationMaxMs: null };
  switch (runtimeId) {
    case 'claude': return { ...common, schemaVersion: 4 as const, runtimeId,
      adapterVersion: CLAUDE_ADAPTER_VERSION, parserVersion: CLAUDE_PARSER_VERSION, executionPlan: null };
    case 'codex': return { ...common, schemaVersion: 5 as const, runtimeId,
      adapterVersion: 's4b-codex-shell-v2' as const, parserVersion: 's4b-codex-json' as const, material };
    case 'opencode': return { ...common, schemaVersion: 6 as const, runtimeId,
      adapterVersion: OPENCODE_ADAPTER_VERSION, parserVersion: OPENCODE_PARSER_VERSION,
      outputTokenBudget: OPENCODE_OUTPUT_TOKEN_BUDGET, material };
    case 'hermes': return { ...common, schemaVersion: 7 as const, runtimeId,
      adapterVersion: HERMES_ADAPTER_VERSION, parserVersion: HERMES_PARSER_VERSION, material,
      asset: { ...testRuntimeAsset, webMcpClientQualification: { lockSha256: '1'.repeat(64), projectSha256: '2'.repeat(64),
        parentImageDigest: `sha256:${'3'.repeat(64)}`, patchSha256: '4'.repeat(64) } } };
  }
}
