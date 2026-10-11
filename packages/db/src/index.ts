import { PrismaClient } from '@prisma/client';

// Singleton PrismaClient instance — reused across the application.
// In development, store on globalThis to survive HMR reloads.
const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined };

export const prisma: PrismaClient =
  globalForPrisma.prisma ??
  new PrismaClient({
    log:
      process.env['NODE_ENV'] === 'development'
        ? ['query', 'warn', 'error']
        : ['warn', 'error'],
  });

if (process.env['NODE_ENV'] !== 'production') {
  globalForPrisma.prisma = prisma;
}

export async function disconnectPrisma(): Promise<void> {
  await prisma.$disconnect();
}

// Re-export all Prisma generated types for convenience
export { PrismaClient } from '@prisma/client';
export type {
  User,
  Task,
  TaskEvent,
  Session,
  FmSettings,
  StoredArtifact,
  SharedResult,
  Prisma,
} from '@prisma/client';
export {
  TaskStatus,
  PlanTier,
  TaskTemplate,
  SandboxEventType,
} from '@prisma/client';
