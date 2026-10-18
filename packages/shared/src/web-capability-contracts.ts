import { z } from 'zod';

export const TaskWebBindingSchema = z.object({
  version: z.literal(1), providerAccountId: z.string().min(1).max(128),
  runtimeId: z.enum(['codex', 'opencode', 'hermes']).optional(),
  policyRevision: z.string().min(1).max(128), bundleDigest: z.string().regex(/^[a-f0-9]{64}$/),
  configDigest: z.string().regex(/^[a-f0-9]{64}$/),
  generation: z.string().uuid(),
}).strict();
export type TaskWebBinding = z.infer<typeof TaskWebBindingSchema>;

export const WebToolInputSchema = z.discriminatedUnion('tool', [
  z.object({ tool: z.literal('search'), query: z.string() }).strict(),
  z.object({ tool: z.literal('fetch_content'), urls: z.array(z.string()) }).strict(),
]);
export type WebToolInput = z.infer<typeof WebToolInputSchema>;
