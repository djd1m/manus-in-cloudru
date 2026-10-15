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
import type { PreparationConfig } from './services/harness-preparation-config.js';
import { HarnessValidationService } from './services/harness-validation.js';
import { e2bAssetControl, observeAssetControl, observeGuest, type AssetControl } from './services/e2b-asset-observer.js';
import { harnessValidationRoutes } from './routes/harness-validation.js';
import { harnessLibraryRoutes } from './routes/harness-library.js';
import { wsStreamRoutes } from './routes/ws-stream.js';
import { personalRuntimeRoutes } from './routes/personal-runtime.js';
import { authorizeRuntimeLaunch } from './services/runtime-admission.js';
import { loadRuntimeConfigs } from './services/runtime-configs.js';
import { loadWebCapabilityPolicy, syncWebPolicy } from './services/web-policy.js';
import { createTaskWebCapability } from './services/web-capability.js';
import { reconcileWebRequests } from './services/web-budget.js';

export async function createApp(options: { sandboxFactory?: E2BSandboxFactory; mode?: 'live' | 'demo';
  publicGitTransportFactory?: (hosts: Set<string>) => ExternalSourceFetch;
  testWebTransport?: typeof fetch;
  testPreparation?: { assetControl: AssetControl; config: PreparationConfig; codexConfig?: PreparationConfig; opencodeConfig?: PreparationConfig; hermesConfig?: PreparationConfig } } = {}) {
if (options.testPreparation && config.NODE_ENV !== 'test') throw new Error('Test preparation injection requires NODE_ENV=test');
if (options.testWebTransport && config.NODE_ENV !== 'test') throw new Error('Test web transport requires NODE_ENV=test');
const mode = options.mode ?? config.SANDBOX_MODE;
if (mode === 'demo' && config.NODE_ENV === 'production') throw new Error('Demo sandbox is unavailable in production');
const missingLiveConfig = liveSandboxConfigMissing(config);
const configured = mode === 'demo' || missingLiveConfig.length === 0
  || (config.NODE_ENV === 'test' && Boolean(options.sandboxFactory && options.testPreparation?.config.asset));
const templateReference = options.testPreparation?.config.asset?.selector ?? config.E2B_TEMPLATE_ID ?? 'demo-template';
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

const runtimeConfigs = loadRuntimeConfigs();
const preparationConfig = options.testPreparation?.config ?? runtimeConfigs.claude;
runtimeConfigs.claude = preparationConfig;
if (options.testPreparation?.codexConfig) runtimeConfigs.codex = options.testPreparation.codexConfig;
if (options.testPreparation?.opencodeConfig) runtimeConfigs.opencode = options.testPreparation.opencodeConfig;
if (options.testPreparation?.hermesConfig) runtimeConfigs.hermes = options.testPreparation.hermesConfig;
const taskRepository = new TaskRepository(prisma);
const webPolicy = loadWebCapabilityPolicy();
await syncWebPolicy(prisma, webPolicy);
const harnessLibrary = new HarnessLibrary(prisma, templateReference, configured && mode === 'live', preparationConfig, runtimeConfigs);
const harnessImports = new HarnessImportService(prisma);
const fmSettings = new FmSettingsService(prisma, config.FM_ENCRYPTION_KEY);
const wsManager = createWsManager(app.log);
const rateLimiter = new RateLimiter({ windowMs: 60_000, maxRequests: 10 });
const loginRateLimiter = new RateLimiter({
  windowMs: config.LOGIN_RATE_LIMIT_WINDOW_MS,
  maxRequests: config.LOGIN_RATE_LIMIT_MAX,
});

// E2B sandbox factory — bridges the real E2B SDK to SandboxManager's interface.
const e2bFactory = configured && mode === 'live' && !options.testPreparation
  ? makePrivateSandboxFactory({
      apiKey: config.E2B_API_KEY!,
      apiUrl: config.E2B_API_URL!,
      domain: config.E2B_DOMAIN,
      sandboxUrl: config.E2B_SANDBOX_URL,
      allowedOutCidrs: config.E2B_ALLOWED_OUT_CIDRS,
    })
  : ({ create: async () => { throw new Error('Private E2B configuration is incomplete'); } } satisfies E2BSandboxFactory);

const assetControl = options.testPreparation?.assetControl
  ?? (configured && mode === 'live' ? e2bAssetControl({ apiKey: config.E2B_API_KEY!, apiUrl: config.E2B_API_URL! }) : null);
const validationService = new HarnessValidationService(prisma, options.sandboxFactory ?? e2bFactory, assetControl, preparationConfig, templateReference, runtimeConfigs);
await taskRepository.reconcileCleanup(options.sandboxFactory ?? e2bFactory).catch((error) => app.log.error({ error }, 'Task cleanup reconciliation failed'));
await reconcileWebRequests(prisma).catch((error) => app.log.error({ kind: error instanceof Error ? error.name : 'unknown' }, 'Web receipt reconciliation failed'));
await validationService.reconcile().catch((error) => app.log.error({ error }, 'Validation cleanup reconciliation failed'));
const sandboxManager = new SandboxManager(
  {
    templateId: templateReference,
    taskTimeoutMs: config.TASK_TIMEOUT_MS,
  },
  options.sandboxFactory ?? (mode === 'demo' ? demoSandboxFactory : e2bFactory),
  app.log as never,
  { pre: async (asset, deadlineAt) => {
      const identity = (value: typeof asset) => JSON.stringify(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)));
      if (!assetControl || [runtimeConfigs.claude.asset, runtimeConfigs.codex.asset, runtimeConfigs.opencode.asset, runtimeConfigs.hermes.asset]
        .filter((candidate) => candidate && identity(asset) === identity(candidate)).length !== 1) throw new Error('Runtime asset changed');
      await observeAssetControl(asset, assetControl, deadlineAt);
    },
    guest: async (asset, sandbox, deadlineAt) => { if (!assetControl) throw new Error('Runtime asset control unavailable');
      const identity = (value: typeof asset) => JSON.stringify(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)));
      await observeGuest(asset, sandbox, assetControl, deadlineAt,
        runtimeConfigs.hermes.asset && identity(asset) === identity(runtimeConfigs.hermes.asset) ? 'hermes'
        : runtimeConfigs.opencode.asset && identity(asset) === identity(runtimeConfigs.opencode.asset) ? 'opencode'
          : runtimeConfigs.codex.asset && identity(asset) === identity(runtimeConfigs.codex.asset) ? 'codex' : 'claude'); } },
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
    await routeApp.register(personalRuntimeRoutes, { db: prisma, fmSettings, taskRepository, sandboxManager,
      wsManager, preparationConfig, runtimeConfigs, templateReference, liveAvailable: configured && mode === 'live', webPolicy });
    await routeApp.register(harnessValidationRoutes, { service: validationService });
    await routeApp.register(harnessLibraryRoutes, { library: harnessLibrary, runtimeStatus: mode === 'demo' ? 'demo' : configured ? 'available' : 'unavailable' });
    await routeApp.register(harnessImportRoutes, { service: harnessImports, limiter: rateLimiter, transportFactory: options.publicGitTransportFactory });

    // Task CRUD routes
    await routeApp.register(taskRoutes, {
      prefix: '/tasks',
      db: prisma,
      taskRepository,
      wsManager,
      rateLimiter,
      sandboxManager,
      authorizeLaunch: (input: Parameters<typeof authorizeRuntimeLaunch>[2]) => authorizeRuntimeLaunch(prisma, fmSettings, input, runtimeConfigs, webPolicy),
      isSandboxConfigured: () => configured,
      sandboxMode: mode,
      templateReference,
      taskTimeoutMs: config.TASK_TIMEOUT_MS,
      createWebHost: (taskId: string, ownerId: string, binding: import('@manusru/shared').TaskWebBinding) => {
        if (!webPolicy.enabled || !webPolicy.apiKey) throw new Error('Web capability unavailable');
        return createTaskWebCapability(prisma, { taskId, ownerId, binding, apiKey: webPolicy.apiKey, transport: options.testWebTransport });
      },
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
