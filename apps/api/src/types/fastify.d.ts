import type { User, Session } from 'lucia';
import type { Auth } from '../lib/auth.js';

declare module 'fastify' {
  interface FastifyRequest {
    lucia: Auth;
    user: User | null;
    session: Session | null;
  }

  interface FastifyInstance {
    authenticate: (
      request: FastifyRequest,
      reply: import('fastify').FastifyReply,
    ) => Promise<void>;
  }
}
