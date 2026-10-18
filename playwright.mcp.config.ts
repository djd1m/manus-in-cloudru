import config from './playwright.config.js';
import { defineConfig } from '@playwright/test';
import { randomUUID } from 'node:crypto';

const accountId = `s5a-fixture-${randomUUID()}`;
const servers = Array.isArray(config.webServer) ? config.webServer : [config.webServer!];
export default defineConfig({ ...config, testMatch: 'mcp-web.spec.ts', timeout: 120_000,
  webServer: servers.map((server, index) => index === 0 ? { ...server, env: { ...server.env,
    S5A_MCP_E2E: '1', S5B_MCP_E2E: '1', WEB_ENABLED: '1', WEB_PROVIDER_ACCOUNT_ID: accountId,
    WEB_POLICY_REVISION: 's5a-fixture-v1', TINYFISH_API_KEY: 'synthetic-s5a-local-only' } } : server) });
