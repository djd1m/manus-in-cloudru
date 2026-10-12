import { createHash } from 'node:crypto';
import { HarnessRecipeSchema, type HarnessRecipe, type RuntimeAsset } from '@manusru/shared';

export function preparationFingerprint(input: {
  harnessId: string; recipe: HarnessRecipe; sourceDigest: string | null; entries: string[];
  asset: RuntimeAsset; modelId: string;
}) {
  return createHash('sha256').update(JSON.stringify({
    harnessId: input.harnessId, recipe: input.recipe, sourceDigest: input.sourceDigest, entries: input.entries,
    asset: input.asset, modelId: input.modelId, network: 'npm-bootstrap-v1',
  })).digest('hex');
}
export function currentRecipe(value: unknown): HarnessRecipe | null {
  if (value === null || value === undefined) return null;
  return HarnessRecipeSchema.parse(value);
}
