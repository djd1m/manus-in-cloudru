import { describe, expect, it } from 'vitest';
import { ExecutionSnapshotSchema, ExecutionSnapshotV7Schema, HERMES_ADAPTER_VERSION, HERMES_PARSER_VERSION,
  MODEL_METADATA_VERSION, executionMaterialOf, executionPlanOf } from '@manusru/shared';

const probe = { schemaVersion: 7, runtimeId: 'hermes', purpose: 'runtime_validation',
  templateReference: 'fixture:build-00000000-0000-4000-8000-000000000000', registryVersion: 'registry',
  modelId: 'MiniMaxAI/MiniMax-M2.5', contextLength: 196608, modelMetadataVersion: MODEL_METADATA_VERSION,
  adapterVersion: HERMES_ADAPTER_VERSION, parserVersion: HERMES_PARSER_VERSION,
  authorization: { checkId: '11111111-2222-4333-8444-555555555560', settingsVersion: 1,
    configurationGeneration: '11111111-2222-4333-8444-555555555561' },
  material: null, nonce: 'a'.repeat(48), asset: { identityKind: 'operator-observed-build-v1', expectedTemplateId: 'fixture',
    expectedBuildId: '00000000-0000-4000-8000-000000000000', selector: 'fixture:build-00000000-0000-4000-8000-000000000000',
    operatorAssetRevision: 'synthetic', cliVersion: 'Hermes Agent vunknown (2026.9.24)', profileSchemaVersion: 1,
    launcherSha256: 'a'.repeat(64), configuratorSha256: 'b'.repeat(64), helperSha256: 'c'.repeat(64), imageDigest: null } };

describe('Hermes V7 authority', () => {
  it('decodes only a strict Hermes snapshot and never produces a Claude execution plan', () => {
    const snapshot = ExecutionSnapshotSchema.parse(probe);
    expect(snapshot.schemaVersion).toBe(7);
    expect(executionPlanOf(snapshot)).toBeNull();
    expect(executionMaterialOf(snapshot)).toBeNull();
    expect(ExecutionSnapshotV7Schema.safeParse({ ...probe, web: { enabled: true } }).success).toBe(false);
    expect(ExecutionSnapshotV7Schema.safeParse({ ...probe, runtimeId: 'claude' }).success).toBe(false);
    expect(ExecutionSnapshotV7Schema.safeParse({ ...probe, adapterVersion: 'stale' }).success).toBe(false);
  });
});
