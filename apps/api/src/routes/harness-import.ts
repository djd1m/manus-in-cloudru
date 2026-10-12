import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { createHash } from 'node:crypto';
import { HarnessImportService, PreviewExpired } from '../services/harness-import.js';
import { catalogueSource, listHarnessCatalog } from '../services/harness-catalog.js';
import { inspectHarnessArchive, inspectSourceFiles, SourceInputError } from '../services/harness-archive.js';
import { resolvePublicGitSource } from '../services/public-git-source.js';
import type { ExternalSourceFetch } from '../services/external-source-fetch.js';
import { HarnessConflict, HarnessMissing } from '../services/harness-library.js';
import type { RateLimiter } from '../middleware/rate-limiter.js';

const target = z.object({ targetHarnessId: z.string().uuid(), expectedRevisionId: z.string().uuid(), expectedName: z.string().min(1).max(100) });
const optionalTarget = { targetHarnessId: z.string().uuid().optional(), expectedRevisionId: z.string().uuid().optional(), expectedName: z.string().min(1).max(100).optional() };
const body = z.union([z.object({ catalogueId: z.string().max(50), ...optionalTarget }).strict(), z.object({ url: z.string().url().max(2048), ...optionalTarget }).strict()]);
const confirmBody = z.object({ expectedContentDigest: z.string().regex(/^[a-f0-9]{64}$/), displayName: z.string().trim().min(1).max(100).optional(), selectedSourceEntries: z.array(z.string().min(1).max(512)).max(1).optional() }).strict();
const active = new Set<string>();
export async function harnessImportRoutes(app: FastifyInstance, opts: { service: HarnessImportService; limiter: RateLimiter; transportFactory?: (hosts: Set<string>) => ExternalSourceFetch }) {
  app.setErrorHandler((error, _req, reply) => {
    if (error instanceof SourceInputError) {
      if (error.retryAfterSeconds) reply.header('Retry-After', String(error.retryAfterSeconds));
      return reply.status(error.status).send({ error: 'SOURCE_INVALID', message: error.message });
    }
    if (error instanceof PreviewExpired) return reply.status(410).send({ error: 'PREVIEW_EXPIRED', message: 'Срок просмотра истёк' });
    if (error instanceof HarnessMissing) return reply.status(404).send({ error: 'NOT_FOUND' });
    if (error instanceof HarnessConflict) return reply.status(409).send({ error: 'CONFLICT', message: error.message });
    if (error instanceof z.ZodError) return reply.status(400).send({ error: 'VALIDATION_ERROR', message: 'Неверные данные' });
    return reply.send(error);
  });
  app.get('/harness-catalog', { preHandler: [app.authenticate] }, () => listHarnessCatalog());
  app.post('/harness-imports/preview', { preHandler: [app.authenticate], bodyLimit: 11 * 1024 * 1024 }, async (req, reply) => {
    const userId = req.user!.id;
    if (opts.limiter.isExceeded(userId)) { reply.header('Retry-After', String(opts.limiter.getRetryAfter(userId))); return reply.status(429).send({ error: 'RATE_LIMIT_EXCEEDED', message: 'Слишком много попыток импорта' }); }
    opts.limiter.increment(userId);
    if (active.has(userId)) return reply.status(429).send({ error: 'IMPORT_ACTIVE', message: 'Предыдущая загрузка ещё выполняется' });
    active.add(userId);
    try {
      let inspected; let kind: 'catalogue' | 'upload' | 'git'; let ref: string; let commit: string | undefined; let proposedName: string; let transportDigest: string;
      let binding: z.infer<typeof target> | undefined;
      if (req.isMultipart()) {
        let fileSeen = false; let metaSeen = false; let fileName = ''; let data = Buffer.alloc(0);
        for await (const part of req.parts({ limits: { files: 1, fields: 1, fileSize: 10 * 1024 * 1024, parts: 2 } })) {
          if (part.type === 'file') {
            if (fileSeen || part.fieldname !== 'file') throw new SourceInputError('Допускается один файл'); fileSeen = true; fileName = part.filename;
            const chunks: Buffer[] = []; let size = 0;
            for await (const chunk of part.file) { size += chunk.length; if (size > 10 * 1024 * 1024) throw new SourceInputError('Файл слишком велик', 413); chunks.push(chunk); }
            if (part.file.truncated) throw new SourceInputError('Файл слишком велик', 413);
            data = Buffer.concat(chunks);
          } else {
            if (metaSeen || part.fieldname !== 'metadata' || typeof part.value !== 'string' || part.value.length > 500) throw new SourceInputError('Неверные метаданные');
            metaSeen = true;
            try { binding = target.parse(JSON.parse(part.value)); } catch { throw new SourceInputError('Неверные метаданные'); }
          }
        }
        if (!fileSeen) throw new SourceInputError('Выберите файл');
        if (!/^[^/\\\u0000-\u001f\u007f]{1,100}$/u.test(fileName)) throw new SourceInputError('Недопустимое имя файла');
        if (fileName === 'SKILL.md') inspected = inspectSourceFiles([{ path: 'SKILL.md', bytes: data }]);
        else if (/\.zip$/i.test(fileName)) inspected = await inspectHarnessArchive(data);
        else throw new SourceInputError('Поддерживаются SKILL.md и ZIP');
        kind = 'upload'; ref = fileName.slice(0, 100); proposedName = fileName === 'SKILL.md' ? 'Навык' : fileName.replace(/\.zip$/i, '').trim().slice(0,100) || 'Архив'; transportDigest = createHash('sha256').update(data).digest('hex');
      } else {
        const input = body.parse(req.body);
        if (input.targetHarnessId || input.expectedRevisionId || input.expectedName) binding = target.parse(input);
        if ('catalogueId' in input) {
          const found = await catalogueSource(input.catalogueId);
          if (!found) throw new SourceInputError('Элемент каталога не найден');
          inspected = found.source; kind = 'catalogue'; ref = input.catalogueId; proposedName = found.name;
          transportDigest = inspected.contentDigest;
        } else {
          const git = await resolvePublicGitSource(input.url, opts.transportFactory);
          inspected = await inspectHarnessArchive(git.archive, git.selectedDirectory);
          kind = 'git'; ref = git.sourceRef; commit = git.resolvedCommit;
          const segments = new URL(input.url).pathname.split('/').filter(Boolean);
          const marker = segments.indexOf('-');
          proposedName = (segments[(marker > 1 ? marker - 1 : 1)] ?? 'Git источник').replace(/\.git$/i, '').slice(0,100);
          transportDigest = createHash('sha256').update(git.archive).digest('hex');
        }
      }
      const preview = await opts.service.create(userId, { kind, ref, commit, proposedName, inspected, transportDigest, ...binding });
      return reply.status(201).send(preview);
    } finally { active.delete(userId); }
  });
  app.get('/harness-imports/:id', { preHandler: [app.authenticate] }, async (req) => opts.service.get(req.user!.id, z.object({ id: z.string().uuid() }).parse(req.params).id));
  app.post('/harness-imports/:id/confirm', { preHandler: [app.authenticate] }, async (req) => opts.service.confirm(req.user!.id, z.object({ id: z.string().uuid() }).parse(req.params).id, confirmBody.parse(req.body)));
}
