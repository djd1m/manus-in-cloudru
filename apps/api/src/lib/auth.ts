import { Lucia } from 'lucia';
import { PrismaAdapter } from '@lucia-auth/adapter-prisma';
import type { PrismaClient } from '@manusru/db';
import type { PlanTier } from '@manusru/db';

export function createLucia(prisma: PrismaClient): Lucia<Record<never, never>, { email: string; name: string; plan: PlanTier }> {
  const adapter = new PrismaAdapter(prisma.session as never, prisma.user as never);

  return new Lucia(adapter, {
    sessionCookie: {
      name: 'manusru_session',
      attributes: {
        secure: process.env['NODE_ENV'] === 'production',
        sameSite: 'lax',
      },
    },
    getUserAttributes: (attributes) => ({
      email: attributes.email,
      name: attributes.name,
      plan: attributes.plan,
    }),
  });
}

export type Auth = ReturnType<typeof createLucia>;

declare module 'lucia' {
  interface Register {
    Lucia: Auth;
    DatabaseUserAttributes: {
      email: string;
      name: string;
      plan: PlanTier;
    };
  }
}
