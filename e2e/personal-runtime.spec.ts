import { test } from '@playwright/test';
import { runPersonalRuntimeBrowserFlow } from './personal-runtime-flow.js';

test.skip(process.env.S4A_PERSONAL_REAL_API !== '1', 'Run npm run test:e2e:personal for the bounded live proof');

test('personal Claude check authorizes the selected source and exact artifact against the real provider', async ({ page }) => {
  const key = process.env.S4A_PERSONAL_FM_KEY;
  if (!key) throw new Error('S4A_PERSONAL_FM_KEY is required from the personal secret environment');
  await runPersonalRuntimeBrowserFlow(page, key, false);
});
