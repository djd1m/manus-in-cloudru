import { defineConfig } from 'vitest/config';

export default defineConfig({ test: { globals: true,
  ...(process.env.RUN_DB_TESTS === '1' ? { fileParallelism: false } : {}) } });
