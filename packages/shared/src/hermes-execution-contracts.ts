import { z } from 'zod';
import { HarnessExecutionMaterialSchema } from './codex-execution-contracts.js';
import { RuntimeAssetSchema } from './harness-preparation-contracts.js';
import { TaskWebBindingSchema } from './web-capability-contracts.js';

export const HERMES_ADAPTER_VERSION = 's4d-hermes-native-1';
export const HERMES_PARSER_VERSION = 's4d-hermes-stream-json-1';

export const ExecutionSnapshotV7Schema = z.object({
  schemaVersion: z.literal(7), runtimeId: z.literal('hermes'), purpose: z.enum(['user', 'runtime_validation']),
  templateReference: z.string(), registryVersion: z.string(), modelId: z.string(),
  contextLength: z.number().int().positive(), modelMetadataVersion: z.string(),
  adapterVersion: z.literal(HERMES_ADAPTER_VERSION), parserVersion: z.literal(HERMES_PARSER_VERSION),
  authorization: z.object({ checkId: z.string().uuid(), settingsVersion: z.number().int().positive(),
    configurationGeneration: z.string().uuid() }),
  material: HarnessExecutionMaterialSchema.nullable(), asset: RuntimeAssetSchema,
  nonce: z.string().regex(/^[a-f0-9]{48}$/).optional(),
  web: TaskWebBindingSchema.optional(),
}).strict().superRefine((value, ctx) => {
  if (value.purpose === 'user' && (!value.material || value.nonce)) ctx.addIssue({ code: 'custom', message: 'User task needs material only' });
  if (value.purpose === 'runtime_validation' && (value.material || !value.nonce)) ctx.addIssue({ code: 'custom', message: 'Probe needs nonce only' });
  if (value.material && Boolean(value.material.recipe) !== Boolean(value.material.preparationFingerprint && value.material.preparationValidationId && value.material.preparationMaxMs))
    ctx.addIssue({ code: 'custom', message: 'Incomplete recipe authority' });
  if (value.purpose !== 'user' && value.web) ctx.addIssue({ code: 'custom', message: 'Validation cannot have web capability' });
});
