import { z } from 'zod';

// ── Task Status ─────────────────────────────────────────────────

export const TaskStatus = z.enum([
  'pending',
  'creating_sandbox',
  'executing',
  'completed',
  'failed',
  'interrupted',
]);
export type TaskStatus = z.infer<typeof TaskStatus>;

// ── User Plan ───────────────────────────────────────────────────

export const PlanTier = z.enum(['free', 'starter', 'pro', 'business']);
export type PlanTier = z.infer<typeof PlanTier>;

export const PLAN_LIMITS = {
  free: { timeoutMs: 10 * 60_000, maxParallel: 1, model: 'sonnet' },
  starter: { timeoutMs: 20 * 60_000, maxParallel: 2, model: 'sonnet' },
  pro: { timeoutMs: 30 * 60_000, maxParallel: 5, model: 'opus' },
  business: { timeoutMs: 60 * 60_000, maxParallel: 10, model: 'opus' },
} as const satisfies Record<PlanTier, PlanLimits>;

export interface PlanLimits {
  timeoutMs: number;
  maxParallel: number;
  model: string;
}

// ── Task Input ──────────────────────────────────────────────────

export const TaskTemplate = z.enum([
  'research',
  'code',
  'browse',
  'webapp',
  'document',
]);
export type TaskTemplate = z.infer<typeof TaskTemplate>;

export const TaskFileSchema = z.object({
  name: z.string().min(1).max(255),
  content: z.instanceof(Buffer),
  size: z.number().max(50 * 1024 * 1024), // 50MB
});
export type TaskFile = z.infer<typeof TaskFileSchema>;

export const TaskInputSchema = z.object({
  taskId: z.string().uuid(),
  text: z.string().min(1).max(10_000),
  files: z.array(TaskFileSchema).max(10).default([]),
  template: TaskTemplate.nullable().default(null),
});
export type TaskInput = z.infer<typeof TaskInputSchema>;

// ── Sandbox Config ──────────────────────────────────────────────

export const SandboxConfigSchema = z.object({
  templateId: z.string().min(1),
});
export type SandboxConfig = z.infer<typeof SandboxConfigSchema>;

// ── Sandbox Events ──────────────────────────────────────────────

export const SandboxEventType = z.enum([
  'agent_message',
  'tool_call',
  'tool_result',
  'subagent_spawn',
  'file_created',
  'error',
  'task_complete',
  'artifacts_ready',
  'console_output',
  'unknown',
]);
export type SandboxEventType = z.infer<typeof SandboxEventType>;

export interface SandboxEvent {
  type: SandboxEventType;
  data: Record<string, unknown>;
  timestamp: number;
}

// ── Raw Agent Events (from Sandbox Agent SDK) ───────────────────

export interface RawAgentEvent {
  type: string;
  [key: string]: unknown;
}

// ── Artifacts ───────────────────────────────────────────────────

export interface Artifact {
  path: string;
  size: number;
  content: Buffer;
}

// ── Errors ──────────────────────────────────────────────────────

export const SANDBOX_ERROR_CODES = [
  'SANDBOX_CREATE_FAILED',
  'AGENT_SDK_TIMEOUT',
  'SESSION_CREATE_FAILED',
  'STREAM_ERROR',
  'ARTIFACT_COLLECT_FAILED',
  'SANDBOX_TIMEOUT',
  'AGENT_EXIT_FAILED',
  'AGENT_REPORTED_ERROR',
] as const;

export type SandboxErrorCode = (typeof SANDBOX_ERROR_CODES)[number];
