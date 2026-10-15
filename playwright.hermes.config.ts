import config from './playwright.config.js';
import { defineConfig } from '@playwright/test';

export default defineConfig({ ...config, testMatch: 'hermes-runtime.spec.ts', timeout: 120_000, workers: 1 });
