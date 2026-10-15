import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
await build({ entryPoints: [fileURLToPath(new URL('../packages/sandbox/assets/web-mcp-server.ts', import.meta.url))],
  outfile: fileURLToPath(new URL('../packages/sandbox/dist/assets/web-mcp-server.cjs', import.meta.url)),
  platform: 'node', format: 'cjs', target: 'node20', bundle: true, minify: false });
