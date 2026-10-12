import { cp } from 'node:fs/promises';
await cp(new URL('../apps/api/src/catalog/', import.meta.url), new URL('../apps/api/dist/catalog/', import.meta.url), { recursive: true });
