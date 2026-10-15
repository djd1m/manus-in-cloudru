import { z } from 'zod';
import { ExecutionSnapshotSchema } from '../harness-contracts.js';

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

// One operator budget for new tasks. Legacy account plans are not execution policy.
export const DEFAULT_TASK_TIMEOUT_MS = 60 * 60_000;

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
  executionSnapshot: ExecutionSnapshotSchema.optional(),
  deadlineAt: z.number().int().positive().optional(),
  harnessSource: z.object({ revisionId: z.string().uuid(), entries: z.array(z.string()), files: z.array(z.object({ path: z.string(), bytes: z.instanceof(Buffer) })).max(200) }).optional(),
});
export type TaskInput = z.infer<typeof TaskInputSchema>;

// ── Sandbox Config ──────────────────────────────────────────────

export const SandboxConfigSchema = z.object({
  templateId: z.string().min(1),
  taskTimeoutMs: z.number().int().min(60_000).max(86_400_000).default(DEFAULT_TASK_TIMEOUT_MS),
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
  'WEB_CAPABILITY_FAILED',
] as const;

export type SandboxErrorCode = (typeof SANDBOX_ERROR_CODES)[number];
