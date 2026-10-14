import config from './playwright.config.js';
import { defineConfig } from '@playwright/test';

export default defineConfig({ ...config, testMatch: 'codex-runtime.spec.ts', timeout: 120_000 });
