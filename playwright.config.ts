import 'dotenv/config';
import { defineConfig, devices } from '@playwright/test';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL must be set in root .env before browser tests');
const testDatabaseUrl = new URL(databaseUrl);
testDatabaseUrl.pathname = '/manusru_e2e';

export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  expect: { timeout: 12_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: 'http://localhost:3212',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'node --env-file=.env node_modules/tsx/dist/cli.mjs e2e/fixture-server.ts',
      url: 'http://127.0.0.1:4211/api/health',
      reuseExistingServer: false,
      timeout: 60_000,
      env: {
        DATABASE_URL: testDatabaseUrl.toString(),
        NODE_ENV: 'test',
        LOG_LEVEL: 'error',
        CORS_ORIGINS: 'http://localhost:3212',
        SANDBOX_MODE: 'demo',
      },
    },
    {
      command: 'node --env-file=.env scripts/run-workspace.mjs @manusru/web dev:e2e',
      url: 'http://localhost:3212/login',
      reuseExistingServer: false,
      timeout: 90_000,
      env: {
        API_URL: 'http://127.0.0.1:4211',
        NEXT_PUBLIC_API_WS_URL: 'ws://localhost:4211',
      },
    },
  ],
});
