import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { HarnessRecipeSchema } from '@manusru/shared';
import { HarnessConflict, HarnessLibrary, HarnessMissing } from '../services/harness-library.js';
import { RuntimeUnavailable } from '../services/runtime-admission.js';

const harnessInput = z.object({ name: z.string().trim().min(1).max(100), instructions: z.string().max(20000) });
const editInput = harnessInput.extend({ expectedRevisionId: z.string().uuid(), expectedName: z.string().trim().min(1).max(100) });
const idInput = z.object({ id: z.string().uuid() });

export async function harnessLibraryRoutes(app: FastifyInstance, opts: { library: HarnessLibrary; runtimeStatus: 'available' | 'demo' | 'unavailable' }) {
  app.setErrorHandler((error, _req, reply) => {
    if (error instanceof z.ZodError) return reply.status(400).send({ error: 'VALIDATION_ERROR', message: 'Неверные данные' });
    if (error instanceof HarnessMissing) return reply.status(404).send({ error: 'NOT_FOUND' });
    if (error instanceof HarnessConflict) return reply.status(409).send({ error: 'SELECTION_STALE', message: error.message });
    if (error instanceof RuntimeUnavailable) return reply.status(409).send({ error: 'RUNTIME_UNAVAILABLE', message: error.message });
    return reply.send(error);
  });
  app.get('/runtimes', { preHandler: [app.authenticate] }, async () => ({ runtimes: [
    { id: 'claude', label: 'Claude', status: opts.runtimeStatus,
      ...(opts.runtimeStatus === 'unavailable' ? { reason: 'Сервер E2B не настроен' } : {}),
      ...(opts.runtimeStatus === 'demo' ? { reason: 'Только тестовая среда без FM/E2B' } : {}) },
    { id: 'codex', label: 'Codex', status: opts.library.codexAvailable() ? opts.runtimeStatus : 'unavailable', reason: opts.library.codexAvailable() ? null : 'Codex asset не настроен' },
    { id: 'opencode', label: 'OpenCode', status: opts.library.opencodeAvailable() ? opts.runtimeStatus : 'unavailable', reason: opts.library.opencodeAvailable() ? null : 'OpenCode asset не настроен' },
    { id: 'hermes', label: 'Hermes', status: opts.library.hermesAvailable() ? opts.runtimeStatus : 'unavailable', reason: opts.library.hermesAvailable() ? null : 'Hermes asset не настроен' },
  ] }));
  app.get('/harnesses', { preHandler: [app.authenticate] }, async (req) => opts.library.list(req.user!.id));
  app.get('/runtime-preferences', { preHandler: [app.authenticate] }, async (req) =>
    (await opts.library.list(req.user!.id)).preference);
  app.post('/harnesses', { preHandler: [app.authenticate] }, async (req, reply) => {
    const body = harnessInput.parse(req.body);
    return reply.status(201).send(await opts.library.create(req.user!.id, body.name, body.instructions));
  });
  app.patch('/harnesses/:id', { preHandler: [app.authenticate] }, async (req) => {
    const { id } = idInput.parse(req.params);
    const body = editInput.parse(req.body);
    return opts.library.edit(req.user!.id, id, body.expectedRevisionId, body.expectedName, body.name, body.instructions);
  });
  app.put('/harnesses/:id/recipe', { preHandler: [app.authenticate] }, async (req) => {
    const { id } = idInput.parse(req.params);
    const body = z.object({ expectedRevisionId: z.string().uuid(), expectedName: z.string().trim().min(1).max(100), recipe: HarnessRecipeSchema.nullable() }).parse(req.body);
    return opts.library.saveRecipe(req.user!.id, id, body.expectedRevisionId, body.expectedName, body.recipe);
  });
  app.delete('/harnesses/:id', { preHandler: [app.authenticate] }, async (req, reply) => {
    const { id } = idInput.parse(req.params);
    const { expectedRevisionId, expectedName } = z.object({ expectedRevisionId: z.string().uuid(), expectedName: z.string().trim().min(1).max(100) }).parse(req.body);
    await opts.library.remove(req.user!.id, id, expectedRevisionId, expectedName);
    return reply.status(204).send();
  });
  app.put('/runtime-preferences', { preHandler: [app.authenticate] }, async (req) => {
    const body = z.object({ runtimeId: z.enum(['claude', 'codex', 'opencode', 'hermes']), harnessId: z.string().uuid().nullable().optional(), expectedVersion: z.number().int().positive(), makeGlobal: z.boolean().optional() }).parse(req.body);
    return opts.library.setDefault(req.user!.id, body.harnessId ?? null, body.expectedVersion, body.runtimeId, body.makeGlobal ?? true);
  });
}
