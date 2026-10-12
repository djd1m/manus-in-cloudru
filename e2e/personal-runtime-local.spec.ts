import { test } from '@playwright/test';
import { runPersonalRuntimeBrowserFlow } from './personal-runtime-flow.js';

test.skip(process.env.S4A_PERSONAL_LOCAL !== '1', 'Run npm run test:e2e:personal:local with the isolated local API fixture');

test('personal Claude check, selected harness artifact and owned cleanup use the local real API', async ({ page }) => {
  await runPersonalRuntimeBrowserFlow(page, 'synthetic-s4a-local-credential', true);
});
