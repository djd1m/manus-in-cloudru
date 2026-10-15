import { copyFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const source = fileURLToPath(new URL('../packages/sandbox/assets/harness-prepare.py', import.meta.url));
const destination = fileURLToPath(new URL('../packages/sandbox/dist/assets/harness-prepare.py', import.meta.url));
await mkdir(fileURLToPath(new URL('../packages/sandbox/dist/assets/', import.meta.url)), { recursive: true });
await copyFile(source, destination);
await import('./build-web-mcp-asset.mjs');
