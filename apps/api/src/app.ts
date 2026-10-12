import Fastify from 'fastify';
import cors from '@fastify/cors';
import cookie from '@fastify/cookie';
import websocket from '@fastify/websocket';
import multipart from '@fastify/multipart';
import { HarnessImportService } from './services/harness-import.js';
import { harnessImportRoutes } from './routes/harness-import.js';
import type { ExternalSourceFetch } from './services/external-source-fetch.js';
import { config, liveSandboxConfigMissing } from './config.js';
import type { HealthResponse } from './schemas.js';
import { prisma } from '@manusru/db';
import { TaskRepository } from './services/task-repository.js';
import { createWsManager } from './services/ws-manager.js';
import { RateLimiter } from './middleware/rate-limiter.js';
import { SandboxManager, demoSandboxFactory } from '@manusru/sandbox';
import type { E2BSandboxFactory } from '@manusru/sandbox';
import { FmSettingsService } from './services/fm-settings.js';
import { fmSettingsRoutes } from './routes/fm-settings.js';
import { makePrivateSandboxFactory } from './services/e2b-factory.js';
import { createLucia } from './lib/auth.js';
import { authPlugin } from './plugins/auth.js';
import { authRoutes } from './routes/auth.js';
import { taskRoutes } from './routes/tasks.js';
import { HarnessLibrary } from './services/harness-library.js';
import { harnessLibraryRoutes } from './routes/harness-library.js';
import { wsStreamRoutes } from './routes/ws-stream.js';

export async function createApp(options: { sandboxFactory?: E2BSandboxFactory; mode?: 'live' | 'demo'; publicGitTransportFactory?: (hosts: Set<string>) => ExternalSourceFetch } = {}) {
const mode = options.mode ?? config.SANDBOX_MODE;
if (mode === 'demo' && config.NODE_ENV === 'production') throw new Error('Demo sandbox is unavailable in production');
const missingLiveConfig = liveSandboxConfigMissing(config);
const configured = mode === 'demo' || missingLiveConfig.length === 0;
const app = Fastify({
  logger: {
    level: config.LOG_LEVEL,
    serializers: { req: (req: { method: string; url: string }) => ({ method: req.method, path: req.url.split('?')[0] }) },
    transport:
      config.NODE_ENV === 'development'
        ? { target: 'pino-pretty', options: { colorize: true } }
        : undefined,
  },
});

// --- Plugins ---

await app.register(cors, {
  origin: config.CORS_ORIGINS,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
});

await app.register(cookie, {
  secret: config.SESSION_SECRET,
});

await app.register(websocket);
await app.register(multipart);

// --- Auth ---

const lucia = createLucia(prisma);
await app.register(authPlugin, { lucia, allowedOrigins: config.CORS_ORIGINS } as never);

// --- Services (singletons) ---

const taskRepository = new TaskRepository(prisma);
const harnessLibrary = new HarnessLibrary(prisma);
const harnessImports = new HarnessImportService(prisma);
const fmSettings = new FmSettingsService(prisma, config.FM_ENCRYPTION_KEY);
const wsManager = createWsManager(app.log);
const rateLimiter = new RateLimiter({ windowMs: 60_000, maxRequests: 10 });
const loginRateLimiter = new RateLimiter({
  windowMs: config.LOGIN_RATE_LIMIT_WINDOW_MS,
  maxRequests: config.LOGIN_RATE_LIMIT_MAX,
});

// E2B sandbox factory — bridges the real E2B SDK to SandboxManager's interface.
const e2bFactory = configured && mode === 'live'
  ? makePrivateSandboxFactory({
      apiKey: config.E2B_API_KEY!,
      apiUrl: config.E2B_API_URL!,
      domain: config.E2B_DOMAIN,
      sandboxUrl: config.E2B_SANDBOX_URL,
      allowedOutCidrs: config.E2B_ALLOWED_OUT_CIDRS,
    })
  : ({ create: async () => { throw new Error('Private E2B configuration is incomplete'); } } satisfies E2BSandboxFactory);

const sandboxManager = new SandboxManager(
  {
    templateId: config.E2B_TEMPLATE_ID ?? 'demo-template',
    taskTimeoutMs: config.TASK_TIMEOUT_MS,
  },
  options.sandboxFactory ?? (mode === 'demo' ? demoSandboxFactory : e2bFactory),
  app.log as never,
);

// --- Routes ---

const startTime = Date.now();

await app.register(
  async (routeApp) => {
    // Health check
    routeApp.get('/health', async (_request, reply) => {
      const body: HealthResponse = {
        status: 'ok',
        uptime: Math.floor((Date.now() - startTime) / 1000),
        version: '0.1.0',
        timestamp: new Date().toISOString(),
      };
      return reply.send({ ...body, sandboxMode: mode, sandboxConfigured: configured });
    });

    // Auth routes
    await routeApp.register(authRoutes, {
      prefix: '/auth',
      prisma,
      loginRateLimiter,
    } as never);

    await routeApp.register(fmSettingsRoutes, { prefix: '/settings/fm', fmSettings } as never);
    await routeApp.register(harnessLibraryRoutes, { library: harnessLibrary, runtimeStatus: mode === 'demo' ? 'demo' : configured ? 'available' : 'unavailable' });
    await routeApp.register(harnessImportRoutes, { service: harnessImports, limiter: rateLimiter, transportFactory: options.publicGitTransportFactory });

    // Task CRUD routes
    await routeApp.register(taskRoutes, {
      prefix: '/tasks',
      taskRepository,
      wsManager,
      rateLimiter,
      sandboxManager,
      resolveFmCredential: (userId: string) => fmSettings.resolveForTask(userId),
      isSandboxConfigured: () => configured,
      sandboxMode: mode,
      templateReference: config.E2B_TEMPLATE_ID ?? 'demo-template',
    } as never);

    // WebSocket stream routes
    await routeApp.register(wsStreamRoutes, {
      prefix: '/tasks',
      taskRepository,
      wsManager,
      allowedOrigins: config.CORS_ORIGINS,
    } as never);
  },
  { prefix: '/api' },
);

app.addHook('onClose', async () => {
  wsManager.closeAll();
  rateLimiter.destroy();
  loginRateLimiter.destroy();
});
return app;
}
