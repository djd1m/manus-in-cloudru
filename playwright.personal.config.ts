import { defineConfig, devices } from '@playwright/test';

const baseURL = process.env.S4A_PERSONAL_WEB_URL;
if (!baseURL || !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/?$/.test(baseURL)) {
  throw new Error('S4A_PERSONAL_WEB_URL must point to an explicitly started local real API web UI');
}
if (!process.env.S4A_PERSONAL_FM_KEY) throw new Error('S4A_PERSONAL_FM_KEY is required from the personal secret environment');
if (!process.env.S4A_PERSONAL_QA_DATABASE_URL || new URL(process.env.S4A_PERSONAL_QA_DATABASE_URL).pathname !== '/manusru_e2e'
  || !['localhost', '127.0.0.1', '[::1]'].includes(new URL(process.env.S4A_PERSONAL_QA_DATABASE_URL).hostname)) {
  throw new Error('S4A_PERSONAL_QA_DATABASE_URL must identify the isolated manusru_e2e database for owned cleanup');
}

export default defineConfig({
  testDir: './e2e', testMatch: 'personal-runtime.spec.ts', timeout: 300_000,
  expect: { timeout: 180_000 }, workers: 1, reporter: 'list',
  use: { baseURL, trace: 'off', video: 'off', screenshot: 'off' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
