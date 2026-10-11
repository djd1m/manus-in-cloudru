import type { FastifyInstance } from 'fastify';
import type { PrismaClient } from '@manusru/db';
import { hash, verify } from '@node-rs/argon2';
import { ZodError } from 'zod';
import { RegisterBodySchema, LoginBodySchema } from '../schemas.js';
import type { RateLimiter } from '../middleware/rate-limiter.js';

const ARGON2_OPTIONS = {
  memoryCost: 19456,
  timeCost: 2,
  outputLen: 32,
  parallelism: 1,
} as const;

export interface AuthRouteDeps {
  prisma: PrismaClient;
  loginRateLimiter: RateLimiter;
}

export async function authRoutes(
  app: FastifyInstance,
  opts: AuthRouteDeps,
): Promise<void> {
  const { prisma, loginRateLimiter } = opts;

  /**
   * POST /register
   * Create user, start session, set cookie.
   */
  app.post('/register', async (req, reply) => {
    let body;
    try {
      body = RegisterBodySchema.parse(req.body);
    } catch (error) {
      if (error instanceof ZodError) {
        return reply.status(400).send({
          statusCode: 400,
          error: 'VALIDATION_ERROR',
          message: 'Неверные данные регистрации',
          details: error.issues,
        });
      }
      throw error;
    }

    // Check for existing user
    const existing = await prisma.user.findUnique({
      where: { email: body.email },
    });
    if (existing) {
      return reply.status(409).send({
        statusCode: 409,
        error: 'EMAIL_TAKEN',
        message: 'Пользователь с таким email уже существует',
      });
    }

    const passwordHash = await hash(body.password, ARGON2_OPTIONS);

    const user = await prisma.user.create({
      data: {
        email: body.email,
        name: body.name,
        passwordHash,
      },
    });

    const session = await req.lucia.createSession(user.id, {});
    const cookie = req.lucia.createSessionCookie(session.id);
    void reply.header('set-cookie', cookie.serialize());

    return reply.status(201).send({
      id: user.id,
      email: user.email,
      name: user.name,
      plan: user.plan,
    });
  });

  /**
   * POST /login
   * Verify credentials, start session, set cookie.
   */
  app.post('/login', async (req, reply) => {
    let body;
    try {
      body = LoginBodySchema.parse(req.body);
    } catch (error) {
      if (error instanceof ZodError) {
        return reply.status(400).send({
          statusCode: 400,
          error: 'VALIDATION_ERROR',
          message: 'Неверные данные входа',
          details: error.issues,
        });
      }
      throw error;
    }

    // Rate limit per IP
    if (loginRateLimiter.isExceeded(req.ip)) {
      const retryAfter = loginRateLimiter.getRetryAfter(req.ip);
      void reply.header('Retry-After', String(retryAfter));
      req.log.warn({ ip: req.ip }, 'Login rate limit exceeded');
      return reply.status(429).send({
        statusCode: 429,
        error: 'RATE_LIMIT_EXCEEDED',
        message: `Слишком много попыток входа. Повторите через ${retryAfter} сек.`,
        retryAfterMs: retryAfter * 1000,
      });
    }

    const user = await prisma.user.findUnique({
      where: { email: body.email },
    });

    if (!user || !user.passwordHash) {
      // Constant-time: hash even when user not found
      await hash(body.password, ARGON2_OPTIONS);
      loginRateLimiter.increment(req.ip);
      req.log.warn({ ip: req.ip, email: body.email }, 'Login failed: user not found');
      return reply.status(401).send({
        statusCode: 401,
        error: 'INVALID_CREDENTIALS',
        message: 'Неверный email или пароль',
      });
    }

    // verify() reads argon2 params from the PHC string — no extra options needed
    const valid = await verify(user.passwordHash, body.password);
    if (!valid) {
      loginRateLimiter.increment(req.ip);
      req.log.warn({ ip: req.ip, email: body.email }, 'Login failed: wrong password');
      return reply.status(401).send({
        statusCode: 401,
        error: 'INVALID_CREDENTIALS',
        message: 'Неверный email или пароль',
      });
    }

    const session = await req.lucia.createSession(user.id, {});
    const cookie = req.lucia.createSessionCookie(session.id);
    void reply.header('set-cookie', cookie.serialize());

    return reply.send({
      id: user.id,
      email: user.email,
      name: user.name,
      plan: user.plan,
    });
  });

  /**
   * POST /logout
   * Invalidate session, clear cookie.
   */
  app.post('/logout', {
    preHandler: [app.authenticate],
  }, async (req, reply) => {
    await req.lucia.invalidateSession(req.session!.id);
    const blankCookie = req.lucia.createBlankSessionCookie();
    void reply.header('set-cookie', blankCookie.serialize());

    return reply.send({ success: true });
  });

  /**
   * GET /me
   * Return current user info.
   */
  app.get('/me', {
    preHandler: [app.authenticate],
  }, async (req, reply) => {
    const user = req.user!;
    return reply.send({
      id: user.id,
      email: user.email,
      name: user.name,
      plan: user.plan,
    });
  });
}
