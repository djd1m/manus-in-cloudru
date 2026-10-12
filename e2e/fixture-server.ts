import { spawnSync } from 'node:child_process';
import { createApp } from '../apps/api/src/app.js';
import { demoSandboxFactory } from '../packages/sandbox/src/demo-sandbox.js';
import type { E2BSandboxFactory } from '../packages/sandbox/src/sandbox-manager.js';
import { ExternalSourceFetch } from '../apps/api/src/services/external-source-fetch.js';
import yazl from 'yazl';

if (process.env.NODE_ENV !== 'test' || process.env.SANDBOX_MODE !== 'demo') {
  throw new Error('Browser fixture requires explicit NODE_ENV=test and SANDBOX_MODE=demo');
}
if (!process.env.DATABASE_URL || new URL(process.env.DATABASE_URL).pathname !== '/manusru_e2e') {
  throw new Error('Browser fixture only runs against the isolated manusru_e2e database');
}

const migration = spawnSync(process.execPath, [
  'node_modules/prisma/build/index.js', 'migrate', 'deploy',
  '--schema', 'packages/db/prisma/schema.prisma',
], { cwd: process.cwd(), env: process.env, stdio: 'inherit' });
if (migration.status !== 0) throw new Error('E2E database migration failed');

async function main() {
  const fixtureCommit = 'a'.repeat(40);
  const writer = new yazl.ZipFile();
  writer.addBuffer(Buffer.from('# Git fixture\nRead references/marker.md'), `s2-source-${fixtureCommit}/docs/SKILL.md`);
  writer.addBuffer(Buffer.from('e2e-git-sibling-marker'), `s2-source-${fixtureCommit}/docs/references/marker.md`);
  writer.end();
  const archiveParts: Buffer[] = [];
  for await (const chunk of writer.outputStream) archiveParts.push(chunk as Buffer);
  const archive = Buffer.concat(archiveParts);
  const pending = new Set<() => void>();
  const controlledDemoFactory: E2BSandboxFactory = {
    async create(...args) {
      const sandbox = await demoSandboxFactory.create(...args);
      return {
        ...sandbox,
        commands: {
          run: async (command, options) => {
            if (command === '/tmp/run-claude.sh') {
              await new Promise<void>((resolve) => pending.add(resolve));
            }
            return sandbox.commands.run(command, options);
          },
        },
      };
    },
  };
  const app = await createApp({ mode: 'demo', sandboxFactory: controlledDemoFactory, publicGitTransportFactory: (hosts) => new ExternalSourceFetch(hosts, {
    resolve: async () => [{ address: '8.8.8.8', family: 4 }],
    connect: async (url) => {
      const path = url.toString();
      if (path === 'https://api.github.com/repos/fixture/s2-source') return { status: 200, headers: {}, body: Buffer.from(JSON.stringify({ default_branch: 'main' })) };
      if (['main', 'v1'].some((ref) => path === `https://api.github.com/repos/fixture/s2-source/commits/${ref}`)) return { status: 200, headers: {}, body: Buffer.from(JSON.stringify({ sha: fixtureCommit })) };
      if (path === `https://codeload.github.com/fixture/s2-source/zip/${fixtureCommit}`) return { status: 200, headers: {}, body: archive };
      return { status: 404, headers: {}, body: Buffer.alloc(0) };
    },
  }) });
  app.get('/__e2e/pending', async () => ({ count: pending.size }));
  app.post('/__e2e/release', async () => {
    for (const resolve of pending) resolve();
    const released = pending.size;
    pending.clear();
    return { released };
  });
  await app.listen({ port: 4211, host: '127.0.0.1' });
  const shutdown = async () => { await app.close(); process.exit(0); };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

main().catch((error) => { console.error(error); process.exit(1); });
