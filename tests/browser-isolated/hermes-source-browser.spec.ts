import { expect, test } from '@playwright/test';

const taskId = 'hermes-source-browser-regression';
const sourceUrl = 'https://www.iana.org/help/example-domains';
const filename = 'regression-report.md';
const artifact = Buffer.from('# Regression report\nИсточник проверен.\n', 'utf8');
const origin = 'http://127.0.0.1:3297';
const task = {
  id: taskId,
  text: 'Проверка отображения источника Hermes',
  template: 'research',
  status: 'completed',
  createdAt: '2026-01-01T00:00:00.000Z',
  completedAt: '2026-01-01T00:01:00.000Z',
  error: null,
  artifacts: [{ path: filename, size: artifact.length }],
  executionSnapshot: { schemaVersion: 7, runtimeId: 'hermes', modelId: 'fixture', material: null },
};
const output = JSON.stringify({ result: JSON.stringify({ results: [{ url: sourceUrl, final_url: sourceUrl }] }) });
const events = [{ type: 'tool_result', timestamp: Date.parse('2026-01-01T00:00:30.000Z'),
  data: { tool: 'mcp-manus_web-fetch', output } }];

test('Hermes nested source and artifact download in the task detail browser', async ({ page }) => {
  const violations: string[] = [];
  await test.step('Isolate browser HTTP and task stream', async () => {
    await page.routeWebSocket('**/*', async (socket) => {
      if (socket.url() !== `ws://127.0.0.1:3297/api/tasks/${taskId}/stream` &&
          socket.url() !== 'ws://127.0.0.1:3297/_next/webpack-hmr') {
        violations.push(`unexpected WebSocket: ${socket.url()}`);
      }
      await socket.close({ code: 1000 });
    });
    await page.route('**/*', async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.origin !== origin) {
        violations.push(`external HTTP: ${request.method()} ${url.origin}${url.pathname}`);
        await route.abort();
        return;
      }
      if (!url.pathname.startsWith('/api/')) {
        await route.continue();
        return;
      }
      const path = url.pathname;
      if (request.method() !== 'GET') {
        violations.push(`mutation: ${request.method()} ${path}`);
        await route.abort();
        return;
      }
      const json = (body: unknown) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
      if (path === '/api/auth/me') return json({ id: 'fixture-owner', email: 'owner@example.test', name: 'Owner' });
      if (path === '/api/tasks') return json({ tasks: [task] });
      if (path === `/api/tasks/${taskId}`) return json({ task, events });
      if (path === `/api/tasks/${taskId}/artifacts/0`) {
        await route.fulfill({ status: 200, body: artifact, headers: {
          'Content-Type': 'text/markdown; charset=utf-8',
          'Content-Disposition': `attachment; filename="${filename}"`,
        } });
        return;
      }
      violations.push(`unexpected API: GET ${path}`);
      await route.abort();
    });
  });

  await test.step('Open real task detail and inspect source', async () => {
    await page.goto(`/tasks/${taskId}`);
    const log = page.getByRole('log', { name: 'События задачи' });
    const anchors = log.locator('a');
    await expect(anchors).toHaveCount(1);
    await expect(anchors).toBeVisible();
    await expect(anchors).toHaveAttribute('href', sourceUrl);
    await expect(anchors).toHaveAttribute('target', '_blank');
    await expect(anchors).toHaveAttribute('rel', 'noopener noreferrer');
  });

  await test.step('Download the fixture artifact through the UI', async () => {
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('link', { name: `Скачать ${filename}` }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe(filename);
    const stream = await download.createReadStream();
    const chunks: Buffer[] = [];
    for await (const chunk of stream) chunks.push(Buffer.from(chunk));
    expect(Buffer.concat(chunks)).toEqual(artifact);
  });

  await test.step('Verify no unexpected traffic', async () => {
    expect(violations).toEqual([]);
  });
});
