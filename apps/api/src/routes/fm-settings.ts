import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { FmSettingsService } from '../services/fm-settings.js';

const putSchema = z.object({
  apiKey: z.string().max(4096).optional(),
  model: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._/-]{0,127}$/),
}).strict();

export async function fmSettingsRoutes(app: FastifyInstance, opts: { fmSettings: FmSettingsService }): Promise<void> {
  app.get('/', { preHandler: [app.authenticate] }, async (req) => opts.fmSettings.getMetadata(req.user!.id));

  app.put('/', { preHandler: [app.authenticate] }, async (req, reply) => {
    const parsed = putSchema.safeParse(req.body);
    if (!parsed.success || (parsed.data.apiKey && /[\x00-\x1f\x7f]/.test(parsed.data.apiKey))) {
      return reply.status(400).send({ error: 'VALIDATION_ERROR' });
    }
    try {
      return await opts.fmSettings.put(req.user!.id, parsed.data.apiKey?.trim() || undefined, parsed.data.model);
    } catch (error) {
      if (error instanceof Error && error.message === 'FM_KEY_REQUIRED') {
        return reply.status(400).send({ error: 'FM_KEY_REQUIRED' });
      }
      throw error;
    }
  });

  app.delete('/', { preHandler: [app.authenticate] }, async (req) => opts.fmSettings.delete(req.user!.id));
}
