import { z } from 'zod';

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
export const ExecutionSnapshotSchema = z.union([ExecutionSnapshotV1Schema, ExecutionSnapshotV2Schema]);
export type ExecutionSnapshot = z.infer<typeof ExecutionSnapshotSchema>;

export const ExecutionSelectionSchema = z.object({
  runtimeId: z.literal('claude').nullable().optional(),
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
