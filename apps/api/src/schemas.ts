import { z } from 'zod';
import { ExecutionSelectionSchema } from '@manusru/shared';

// ---------------------------------------------------------------------------
// Task creation
// ---------------------------------------------------------------------------

export const CreateTaskBodySchema = z.object({
  text: z.string().min(1).max(10_000),
  template: z
    .enum(['research', 'code', 'browse', 'webapp', 'document'])
    .nullable()
    .default(null),
  // files handled separately via multipart
}).and(ExecutionSelectionSchema);

export type CreateTaskBody = z.infer<typeof CreateTaskBodySchema>;

export const CreateTaskResponseSchema = z.object({
  taskId: z.string().uuid(),
  estimatedComplexity: z.enum(['simple', 'medium', 'complex']),
});

export type CreateTaskResponse = z.infer<typeof CreateTaskResponseSchema>;

// ---------------------------------------------------------------------------
// Task list
// ---------------------------------------------------------------------------

export const TaskListQuerySchema = z.object({
  status: z
    .enum(['pending', 'creating_sandbox', 'executing', 'completed', 'failed', 'interrupted'])
    .optional(),
});

export type TaskListQuery = z.infer<typeof TaskListQuerySchema>;

export const TaskListResponseSchema = z.object({
  tasks: z.array(
    z.object({
      id: z.string().uuid(),
      text: z.string(),
      template: z.string().nullable(),
      status: z.enum([
        'pending',
        'creating_sandbox',
        'executing',
        'completed',
        'failed',
        'interrupted',
      ]),
      createdAt: z.string().datetime(),
      completedAt: z.string().datetime().nullable(),
    }),
  ),
});

export type TaskListResponse = z.infer<typeof TaskListResponseSchema>;

// ---------------------------------------------------------------------------
// Task detail
// ---------------------------------------------------------------------------

export const TaskParamsSchema = z.object({
  id: z.string().uuid(),
});

export type TaskParams = z.infer<typeof TaskParamsSchema>;

export const TaskDetailResponseSchema = z.object({
  task: z.object({
    id: z.string().uuid(),
    text: z.string(),
    template: z.string().nullable(),
    status: z.enum([
      'pending',
      'creating_sandbox',
      'executing',
      'completed',
      'failed',
      'interrupted',
    ]),
    createdAt: z.string().datetime(),
    completedAt: z.string().datetime().nullable(),
    artifacts: z.array(
      z.object({
        path: z.string(),
        size: z.number(),
      }),
    ),
  }),
  events: z.array(
    z.object({
      type: z.string(),
      data: z.record(z.unknown()),
      timestamp: z.number(),
    }),
  ),
});

export type TaskDetailResponse = z.infer<typeof TaskDetailResponseSchema>;

// ---------------------------------------------------------------------------
// Send message
// ---------------------------------------------------------------------------

export const SendMessageBodySchema = z.object({
  message: z.string().min(1).max(5_000),
});

export type SendMessageBody = z.infer<typeof SendMessageBodySchema>;

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export const RegisterBodySchema = z.object({
  email: z.string().email('Некорректный email').transform((v) => v.toLowerCase().trim()),
  password: z.string().min(8, 'Пароль должен быть не менее 8 символов'),
  name: z.string().min(1, 'Имя обязательно').max(100),
});

export type RegisterBody = z.infer<typeof RegisterBodySchema>;

export const LoginBodySchema = z.object({
  email: z.string().email('Некорректный email').transform((v) => v.toLowerCase().trim()),
  password: z.string().min(1, 'Пароль обязателен'),
});

export type LoginBody = z.infer<typeof LoginBodySchema>;

export const AuthUserResponseSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  name: z.string(),
  plan: z.enum(['free', 'starter', 'pro', 'business']),
});

export type AuthUserResponse = z.infer<typeof AuthUserResponseSchema>;

// ---------------------------------------------------------------------------
// Health
// ---------------------------------------------------------------------------

export const HealthResponseSchema = z.object({
  status: z.literal('ok'),
  uptime: z.number(),
  version: z.string(),
  timestamp: z.string().datetime(),
});

export type HealthResponse = z.infer<typeof HealthResponseSchema>;
