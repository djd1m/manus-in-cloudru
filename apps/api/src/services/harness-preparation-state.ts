import { createHash } from 'node:crypto';
import { HarnessRecipeSchema, type HarnessRecipe, type RuntimeAsset } from '@manusru/shared';
import { MODEL_METADATA_VERSION, OPENCODE_ADAPTER_VERSION, OPENCODE_PARSER_VERSION, OPENCODE_OUTPUT_TOKEN_BUDGET, HERMES_ADAPTER_VERSION, HERMES_PARSER_VERSION, modelContextLength } from '@manusru/shared';

export function preparationFingerprint(input: {
  harnessId: string; recipe: HarnessRecipe; sourceDigest: string | null; entries: string[];
  asset: RuntimeAsset; modelId: string;
  runtimeId?: 'claude' | 'codex' | 'opencode' | 'hermes';
}) {
  return createHash('sha256').update(JSON.stringify({
    harnessId: input.harnessId, recipe: input.recipe, sourceDigest: input.sourceDigest, entries: input.entries,
    asset: input.asset, modelId: input.modelId, contextLength: modelContextLength(input.modelId),
    modelMetadataVersion: MODEL_METADATA_VERSION, network: 'npm-bootstrap-v1',
    ...(input.runtimeId === 'codex' ? { runtimeId: 'codex' } : {}),
    ...(input.runtimeId === 'opencode' ? { runtimeId: 'opencode', adapterVersion: OPENCODE_ADAPTER_VERSION,
      parserVersion: OPENCODE_PARSER_VERSION, outputTokenBudget: OPENCODE_OUTPUT_TOKEN_BUDGET } : {}),
    ...(input.runtimeId === 'hermes' ? { runtimeId: 'hermes', adapterVersion: HERMES_ADAPTER_VERSION,
      parserVersion: HERMES_PARSER_VERSION } : {}),
  })).digest('hex');
}
export function currentRecipe(value: unknown): HarnessRecipe | null {
  if (value === null || value === undefined) return null;
  return HarnessRecipeSchema.parse(value);
}
