import { describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import { ExecutionSnapshotSchema, MODEL_METADATA_VERSION, OPENCODE_ADAPTER_VERSION,
  OPENCODE_OUTPUT_TOKEN_BUDGET, OPENCODE_PARSER_VERSION } from '@manusru/shared';
import { helperDigest } from '@manusru/sandbox';
import { runtimeIdentityMatches } from '../services/runtime-admission.js';
import { registryVersion } from '../services/harness-selection.js';

const model = 'MiniMaxAI/MiniMax-M2.5';
const selector = 'opencode-template:build-00000000-0000-4000-8000-000000000000';
const asset = { identityKind: 'operator-observed-build-v1' as const, expectedTemplateId: 'opencode-template',
  expectedBuildId: '00000000-0000-4000-8000-000000000000', selector, operatorAssetRevision: 'fixture', cliVersion: '1.18.35',
  profileSchemaVersion: 1 as const, launcherSha256: 'a'.repeat(64), configuratorSha256: 'b'.repeat(64),
  helperSha256: helperDigest(), imageDigest: null };
const config = { asset, maxMs: 120000, reason: null };
const authorization = { checkId: randomUUID(), settingsVersion: 1, configurationGeneration: randomUUID() };
const snapshot = { schemaVersion: 6 as const, runtimeId: 'opencode' as const, purpose: 'runtime_validation' as const,
  templateReference: selector, registryVersion: registryVersion(selector), modelId: model, contextLength: 196608,
  modelMetadataVersion: MODEL_METADATA_VERSION, outputTokenBudget: OPENCODE_OUTPUT_TOKEN_BUDGET,
  adapterVersion: OPENCODE_ADAPTER_VERSION, parserVersion: OPENCODE_PARSER_VERSION,
  authorization, asset, material: null, nonce: 'a'.repeat(48) };

describe('OpenCode current identity', () => {
  it('accepts only the exact V6 current authority and refuses stale budget, adapter and asset', () => {
    expect(ExecutionSnapshotSchema.parse(snapshot)).toMatchObject({ schemaVersion: 6 });
    expect(ExecutionSnapshotSchema.safeParse({ ...snapshot, web: { version: 1 } }).success).toBe(false);
    expect(runtimeIdentityMatches(snapshot, model, selector, config, authorization, 'opencode')).toBe(true);
    expect(runtimeIdentityMatches({ ...snapshot, outputTokenBudget: 64000 }, model, selector, config, authorization, 'opencode')).toBe(false);
    expect(runtimeIdentityMatches({ ...snapshot, adapterVersion: 's4c-old' }, model, selector, config, authorization, 'opencode')).toBe(false);
    expect(runtimeIdentityMatches(snapshot, model, selector, { ...config, asset: { ...asset, helperSha256: 'c'.repeat(64) } }, authorization, 'opencode')).toBe(false);
    expect(runtimeIdentityMatches(snapshot, model, selector, config, { ...authorization, configurationGeneration: randomUUID() }, 'opencode')).toBe(false);
  });
  it('keeps an old Codex snapshot readable without allowing it as OpenCode authority', () => {
    const { outputTokenBudget: _budget, ...base } = snapshot;
    const oldCodex = { ...base, schemaVersion: 5, runtimeId: 'codex', adapterVersion: 's4b-codex', parserVersion: 's4b-codex-json' };
    expect(ExecutionSnapshotSchema.safeParse(oldCodex).success).toBe(true);
    expect(runtimeIdentityMatches(oldCodex, model, selector, config, authorization, 'opencode')).toBe(false);
  });
});
