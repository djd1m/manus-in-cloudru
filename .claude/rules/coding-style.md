# Coding Style

## TypeScript
- Strict mode: `strict: true` in tsconfig.json
- No `any` — use proper types or `unknown`
- Prefer `const` over `let`
- Use Zod for runtime validation, TypeScript for compile-time
- Export types from `packages/shared/types/`

## Naming
- Files: kebab-case (`task-service.ts`, `sandbox-client.ts`)
- Types/Interfaces: PascalCase (`TaskStatus`, `SandboxConfig`)
- Functions: camelCase (`createSandbox`, `streamEvents`)
- Constants: UPPER_SNAKE_CASE (`MAX_TASK_TEXT_LENGTH`)
- Database tables: snake_case (Prisma handles this)

## Structure
- Co-locate tests with source (`task-service.test.ts`)
- One export per file for services/routes
- Group by feature, not by type

## Error Handling
```typescript
// Always typed errors
class SandboxError extends Error {
  constructor(message: string, public code: string, public taskId: string) {
    super(message);
  }
}

// Always try/catch with logging
try {
  await sandboxClient.create(config);
} catch (error) {
  logger.error({ error, taskId }, 'Sandbox creation failed');
  throw new SandboxError('Failed to create sandbox', 'SANDBOX_CREATE_FAILED', taskId);
}
```

## API Pattern
```typescript
// Fastify route with Zod validation
app.post('/api/tasks', {
  schema: {
    body: CreateTaskSchema,
    response: { 201: TaskResponseSchema },
  },
  handler: async (req, reply) => {
    // ...
  },
});
```
