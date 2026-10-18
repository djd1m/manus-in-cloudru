import { z } from 'zod';
import { HarnessRecipeSchema, RuntimeAssetSchema } from './harness-preparation-contracts.js';
import { TaskWebBindingSchema } from './web-capability-contracts.js';

// The material is deliberately runtime neutral. Legacy Claude plans are
// normalized at the boundary; a Codex snapshot never contains a Claude plan.
export const HarnessExecutionMaterialSchema = z.object({
  harnessId: z.string().uuid(), harnessName: z.string(), harnessRevisionId: z.string().uuid(),
  instructionDigest: z.string(), instructions: z.string(),
  sourceBinding: z.object({ sourceId: z.string().uuid(), contentDigest: z.string().regex(/^[a-f0-9]{64}$/),
    sourceKind: z.enum(['catalogue', 'upload', 'git']), resolvedCommit: z.string().nullable(),
    selectedSourceEntries: z.array(z.string()).max(200), format: z.enum(['skill', 'markdown', 'archive']),
    sourceEligibility: z.enum(['passive', 'preparation_required']) }).nullable(),
  recipe: HarnessRecipeSchema.nullable(),
  preparationFingerprint: z.string().nullable(), preparationValidationId: z.string().uuid().nullable(),
  preparationMaxMs: z.number().int().positive().nullable(),
});

export const ExecutionSnapshotV5Schema = z.object({
  schemaVersion: z.literal(5), runtimeId: z.literal('codex'), purpose: z.enum(['user', 'runtime_validation']),
  templateReference: z.string(), registryVersion: z.string(), modelId: z.string(),
  contextLength: z.number().int().positive(), modelMetadataVersion: z.string(),
  // Historical snapshots remain readable; admission and dispatch require the current adapter.
  adapterVersion: z.union([z.literal('s4b-codex'), z.literal('s4b-codex-shell-v2')]), parserVersion: z.literal('s4b-codex-json'),
  authorization: z.object({ checkId: z.string().uuid(), settingsVersion: z.number().int().positive(),
    configurationGeneration: z.string().uuid() }),
  material: HarnessExecutionMaterialSchema.nullable(), asset: RuntimeAssetSchema,
  nonce: z.string().regex(/^[a-f0-9]{48}$/).optional(),
  web: TaskWebBindingSchema.optional(),
}).superRefine((value, ctx) => {
  if (value.purpose === 'user' && (!value.material || value.nonce)) ctx.addIssue({ code: 'custom', message: 'User task needs material only' });
  if (value.purpose === 'runtime_validation' && (value.material || !value.nonce)) ctx.addIssue({ code: 'custom', message: 'Probe needs nonce only' });
  if (value.material && Boolean(value.material.recipe) !== Boolean(value.material.preparationFingerprint && value.material.preparationValidationId && value.material.preparationMaxMs))
    ctx.addIssue({ code: 'custom', message: 'Incomplete recipe authority' });
  if (value.purpose !== 'user' && value.web) ctx.addIssue({ code: 'custom', message: 'Validation cannot have web capability' });
});
export type HarnessExecutionMaterial = z.infer<typeof HarnessExecutionMaterialSchema>;
