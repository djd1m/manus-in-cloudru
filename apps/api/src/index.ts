import { config } from './config.js';
import { createApp } from './app.js';
import { disconnectPrisma } from '@manusru/db';

const app = await createApp();

async function shutdown(signal: string) {
  app.log.info({ signal }, 'Shutting down');
  await app.close();
  await disconnectPrisma();
}

process.once('SIGTERM', () => { void shutdown('SIGTERM'); });
process.once('SIGINT', () => { void shutdown('SIGINT'); });

try {
  await app.listen({ port: config.PORT, host: config.HOST });
  app.log.info({ port: config.PORT, sandboxMode: config.SANDBOX_MODE }, 'API started');
} catch (error) {
  app.log.error({ error }, 'API startup failed');
  process.exitCode = 1;
}
