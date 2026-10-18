import { defineConfig, devices } from '@playwright/test';

const port = 3297;

export default defineConfig({
  testDir: './tests/browser-isolated',
  testMatch: 'hermes-source-browser.spec.ts',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npm exec -- next dev --turbopack --hostname 127.0.0.1 --port ${port}`,
    cwd: './apps/web',
    url: `http://127.0.0.1:${port}/login`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      NEXT_DIST_DIR: '.next-hermes-source-browser',
      NEXT_TELEMETRY_DISABLED: '1',
      API_URL: 'http://127.0.0.1:49999',
      NEXT_PUBLIC_API_WS_URL: `ws://127.0.0.1:${port}`,
    },
  },
});
