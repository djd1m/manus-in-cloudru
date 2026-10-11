import fp from 'fastify-plugin';
import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import type { Auth } from '../lib/auth.js';

export interface AuthPluginOptions {
  lucia: Auth;
  allowedOrigins?: string[];
}

async function authPluginFn(app: FastifyInstance, opts: AuthPluginOptions) {
  const { lucia } = opts;

  app.addHook('onRequest', async (request, reply) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return;
    const origin = request.headers.origin;
    if ((origin && !opts.allowedOrigins?.includes(origin)) || request.headers['sec-fetch-site'] === 'cross-site') {
      return reply.status(403).send({ error: 'ORIGIN_FORBIDDEN' });
    }
  });

  // Decorate every request with lucia, user, session
  app.decorateRequest('lucia', null as unknown as Auth);
  app.decorateRequest('user', null);
  app.decorateRequest('session', null);

  app.addHook('preHandler', async (request, reply) => {
    request.lucia = lucia;

    const sessionId = lucia.readSessionCookie(request.headers.cookie ?? '');
    if (!sessionId) {
      request.user = null;
      request.session = null;
      return;
    }

    const { session, user } = await lucia.validateSession(sessionId);
    request.user = user;
    request.session = session;

    // Refresh cookie if session was recently extended
    if (session?.fresh) {
      const cookie = lucia.createSessionCookie(session.id);
      void reply.header('set-cookie', cookie.serialize());
    }
  });

  // Authenticate decorator — use as preHandler
  const authenticate = async (request: FastifyRequest, reply: FastifyReply) => {
    if (!request.user || !request.session) {
      request.log.warn(
        { method: request.method, path: request.routeOptions.url, ip: request.ip },
        'Unauthenticated request rejected',
      );
      return reply.status(401).send({
        statusCode: 401,
        error: 'UNAUTHORIZED',
        message: 'Требуется авторизация',
      });
    }
  };

  app.decorate('authenticate', authenticate);
}

export const authPlugin = fp(authPluginFn, {
  name: 'auth',
  fastify: '5.x',
});
