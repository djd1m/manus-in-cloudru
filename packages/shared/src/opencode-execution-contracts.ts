import { z } from 'zod';
import { HarnessExecutionMaterialSchema } from './codex-execution-contracts.js';
import { RuntimeAssetSchema } from './harness-preparation-contracts.js';
import { TaskWebBindingSchema } from './web-capability-contracts.js';

export const OPENCODE_ADAPTER_VERSION = 's4c-opencode-native-1';
export const OPENCODE_PARSER_VERSION = 's4c-opencode-json-1';
/** A service generation budget, not an assertion about provider capacity. */
export const OPENCODE_OUTPUT_TOKEN_BUDGET = 32000;

export const ExecutionSnapshotV6Schema = z.object({
  schemaVersion: z.literal(6), runtimeId: z.literal('opencode'), purpose: z.enum(['user', 'runtime_validation']),
  templateReference: z.string(), registryVersion: z.string(), modelId: z.string(),
  contextLength: z.number().int().positive(), modelMetadataVersion: z.string(),
  outputTokenBudget: z.literal(OPENCODE_OUTPUT_TOKEN_BUDGET),
  adapterVersion: z.literal(OPENCODE_ADAPTER_VERSION), parserVersion: z.literal(OPENCODE_PARSER_VERSION),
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
