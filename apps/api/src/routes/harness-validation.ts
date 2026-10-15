import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { HarnessConflict, HarnessMissing } from '../services/harness-library.js';
import type { HarnessValidationService } from '../services/harness-validation.js';

const id = z.object({ id: z.string().uuid() });
export async function harnessValidationRoutes(app: FastifyInstance, opts: { service: HarnessValidationService }) {
  app.setErrorHandler((error, _req, reply) => {
    if (error instanceof z.ZodError) return reply.status(400).send({ error: 'VALIDATION_ERROR' });
    if (error instanceof HarnessMissing) return reply.status(404).send({ error: 'NOT_FOUND' });
    if (error instanceof HarnessConflict) return reply.status(409).send({ error: 'SELECTION_STALE', message: error.message });
    return reply.send(error);
  });
  app.post('/harnesses/:id/validations', { preHandler: [app.authenticate] }, async (req, reply) => {
    const params = id.parse(req.params);
    const body = z.object({ revisionId: z.string().uuid(), kind: z.enum(['syntax', 'preparation']), runtimeId: z.enum(['claude', 'codex', 'opencode', 'hermes']).optional() }).parse(req.body);
    const job = await opts.service.admit(req.user!.id, params.id, body.revisionId, body.kind, body.runtimeId);
    return reply.status(202).send(job);
  });
  app.get('/harness-validations/:id', { preHandler: [app.authenticate] }, async (req) => {
    const params = id.parse(req.params);
    const { after } = z.object({ after: z.coerce.number().int().min(0).max(262144).default(0) }).parse(req.query);
    return opts.service.get(req.user!.id, params.id, after);
  });
  app.post('/harness-validations/:id/retry-cleanup', { preHandler: [app.authenticate] }, async (req) => {
    const params = id.parse(req.params);
    return opts.service.retryCleanup(req.user!.id, params.id);
  });
  app.post('/harness-validations/:id/cancel', { preHandler: [app.authenticate] }, async (req) => {
    const params = id.parse(req.params);
    return opts.service.cancel(req.user!.id, params.id);
  });
}
