import { HarnessRecipeSchema, RuntimeAssetSchema } from './harness-preparation-contracts.js';
import { z } from 'zod';
import { ExecutionSnapshotV5Schema } from './codex-execution-contracts.js';
import { ExecutionSnapshotV6Schema } from './opencode-execution-contracts.js';
import { ExecutionSnapshotV7Schema } from './hermes-execution-contracts.js';
import { TaskWebBindingSchema } from './web-capability-contracts.js';

export const ExecutionSnapshotV1Schema = z.object({
  schemaVersion: z.literal(1),
  runtimeId: z.literal('claude'),
  adapterVersion: z.literal('s1-claude'),
  runtimeVersion: z.string().nullable(),
  templateReference: z.string(),
  registryVersion: z.string(),
  templateIdentityKind: z.enum(['alias', 'immutable']),
  imageDigest: z.string().nullable(),
  harnessId: z.string().uuid(),
  harnessName: z.string(),
  harnessRevisionId: z.string().uuid(),
  instructionDigest: z.string(),
  instructions: z.string(),
  preparationFingerprint: z.string(),
  modelId: z.string(),
});


export const ExecutionSnapshotV2Schema = ExecutionSnapshotV1Schema.omit({ schemaVersion: true, adapterVersion: true }).extend({
  schemaVersion: z.literal(2), adapterVersion: z.literal('s2-source-bridge'),
  sourceId: z.string().uuid(), contentDigest: z.string().regex(/^[a-f0-9]{64}$/),
  sourceKind: z.enum(['catalogue', 'upload', 'git']), resolvedCommit: z.string().nullable(),
  selectedSourceEntries: z.array(z.string().min(1).max(512)).min(1).max(200),
  format: z.enum(['skill', 'markdown', 'archive']), eligibility: z.literal('passive'),
});
export type ExecutionSnapshotV2 = z.infer<typeof ExecutionSnapshotV2Schema>;
export const ExecutionSnapshotV3Schema = ExecutionSnapshotV1Schema.omit({ schemaVersion: true, adapterVersion: true }).extend({
  schemaVersion: z.literal(3), adapterVersion: z.literal('s3-claude-preparation'),
  recipe: HarnessRecipeSchema, asset: RuntimeAssetSchema,
  sourceBinding: z.object({ sourceId: z.string().uuid(), contentDigest: z.string().regex(/^[a-f0-9]{64}$/),
    sourceKind: z.enum(['catalogue', 'upload', 'git']), resolvedCommit: z.string().nullable(),
    selectedSourceEntries: z.array(z.string()).max(200), format: z.enum(['skill', 'markdown', 'archive']),
    sourceEligibility: z.enum(['passive', 'preparation_required']) }).nullable(),
  preparationValidationId: z.string().uuid(), preparationMaxMs: z.number().int().positive(), networkProfile: z.literal('npm-bootstrap-v1'),
});
export const ExecutionPlanSchema = z.union([ExecutionSnapshotV1Schema, ExecutionSnapshotV2Schema, ExecutionSnapshotV3Schema]);
export const ExecutionSnapshotV4Schema = z.object({
  schemaVersion: z.literal(4), runtimeId: z.literal('claude'), purpose: z.enum(['user', 'runtime_validation']),
  templateReference: z.string(), registryVersion: z.string(), modelId: z.string(),
  contextLength: z.number().int().positive(), modelMetadataVersion: z.string(),
  adapterVersion: z.string(), parserVersion: z.string(),
  authorization: z.object({ checkId: z.string().uuid(), settingsVersion: z.number().int().positive(),
    configurationGeneration: z.string().uuid() }),
  executionPlan: ExecutionPlanSchema.nullable(), asset: RuntimeAssetSchema,
  nonce: z.string().optional(),
  web: TaskWebBindingSchema.optional(),
}).superRefine((value, ctx) => {
  if (value.purpose !== 'user' && value.web) ctx.addIssue({ code: 'custom', message: 'Validation cannot have web capability' });
});
export const ExecutionSnapshotSchema = z.union([ExecutionPlanSchema, ExecutionSnapshotV4Schema, ExecutionSnapshotV5Schema, ExecutionSnapshotV6Schema, ExecutionSnapshotV7Schema]);
export type ExecutionSnapshot = z.infer<typeof ExecutionSnapshotSchema>;
export type ExecutionPlan = z.infer<typeof ExecutionPlanSchema>;
export function executionPlanOf(snapshot: ExecutionSnapshot | undefined): ExecutionPlan | null {
  return snapshot?.schemaVersion === 4 ? snapshot.executionPlan : snapshot?.schemaVersion === 5 || snapshot?.schemaVersion === 6 || snapshot?.schemaVersion === 7 ? null : snapshot ?? null;
}

export const ExecutionSelectionSchema = z.object({
  runtimeId: z.enum(['claude', 'codex', 'opencode', 'hermes']).nullable().optional(),
  harnessRevisionId: z.string().uuid().nullable().optional(),
  preferenceVersion: z.number().int().positive().optional(),
}).superRefine((value, ctx) => {
  const hasRuntime = value.runtimeId != null;
  const hasRevision = value.harnessRevisionId != null;
  if (hasRuntime !== hasRevision || (('runtimeId' in value || 'harnessRevisionId' in value) && !hasRuntime)) {
    ctx.addIssue({ code: 'custom', message: 'Укажите одновременно runtimeId и harnessRevisionId' });
  }
});
export type ExecutionSelection = z.infer<typeof ExecutionSelectionSchema>;
