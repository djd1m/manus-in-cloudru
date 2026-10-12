import { spawnSync } from 'node:child_process';
import { createApp } from '../apps/api/src/app.js';
import { demoSandboxFactory } from '../packages/sandbox/src/demo-sandbox.js';
import type { E2BSandboxFactory } from '../packages/sandbox/src/sandbox-manager.js';
import { ExternalSourceFetch } from '../apps/api/src/services/external-source-fetch.js';
import yazl from 'yazl';
import { helperDigest } from '../packages/sandbox/src/harness-preparation.js';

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
  const s3Asset = { identityKind: 'operator-observed-build-v1' as const, expectedTemplateId: 'fixture-template',
    expectedBuildId: '00000000-0000-4000-8000-000000000000', selector: 'fixture-template:build-00000000-0000-4000-8000-000000000000',
    operatorAssetRevision: 'fixture-v1', cliVersion: '2.1.296', profileSchemaVersion: 1 as const,
    launcherSha256: 'a'.repeat(64), configuratorSha256: 'b'.repeat(64), helperSha256: helperDigest(), imageDigest: null };
  const s3Stats = { creates: 0, kills: 0, preparationRuns: 0, agentRuns: 0 };
  const s3Factory: E2BSandboxFactory = { async create(_selector, opts) {
    if (Object.keys(opts.envs).length) throw new Error('S3 fixture must create keylessly');
    s3Stats.creates++;
    const sandbox = await demoSandboxFactory.create('fixture', opts);
    const written = new Map<string, string>();
    const files = { write: async (path: string, content: string | Buffer) => {
      written.set(path, Buffer.isBuffer(content) ? content.toString('utf8') : content);
      await sandbox.files.write(path, content);
    }, read: sandbox.files.read };
    return { ...sandbox, sandboxId: `fixture-s3-${s3Stats.creates}`,
      getInfo: async () => ({ templateId: s3Asset.expectedTemplateId }),
      files,
      commands: { run: async (command, options) => {
        if (command.includes('sha256sum /opt/e2b-agent/run-agent.py')) return { exitCode: 0, stderr: '',
          stdout: `${s3Asset.launcherSha256}  /opt/e2b-agent/run-agent.py\n${s3Asset.configuratorSha256}  /opt/e2b-agent/configure.py\n${s3Asset.cliVersion} (Claude Code)\n` };
        if (command.startsWith('python3 /tmp/manus-harness-prepare.py')) {
          s3Stats.preparationRuns++;
          if (options?.envs?.FM_API_KEY) throw new Error('Preparation received FM key');
          const recipe = JSON.parse(await files.read('/tmp/manus-recipe.json')) as { steps: string[] };
          await files.write('/tmp/manus-handoff.json', JSON.stringify({ exitCode: 0, step: recipe.steps.length,
            log: 'fixture prepared', truncated: false, cwd: '/workspace', env: { TEST_VALUE: 'fixture' } }));
          return { exitCode: 0, stdout: '', stderr: '' };
        }
        if (command === '/tmp/run-claude.sh') {
          s3Stats.agentRuns++;
          if (!options?.envs?.FM_API_KEY || !options.envs.FM_MODEL || options.envs.FM_CONTEXT_LENGTH !== '196608'
            || Object.keys(options.envs).sort().join(',') !== 'FM_API_KEY,FM_CONTEXT_LENGTH,FM_MODEL') {
            throw new Error('Agent SDK credential phase mismatch');
          }
          const prompt = await files.read('/tmp/prompt.txt');
          if (prompt === 'Use the Bash tool to run /bin/bash /tmp/manus-personal-runtime-probe.sh. Then reply briefly.') {
            const script = written.get('/tmp/manus-personal-runtime-probe.sh');
            const probe = script?.match(/^#!\/bin\/bash\nset -euo pipefail\nprintf '%s' '([a-f0-9]{48})' > \/artifacts\/runtime-check\.txt\n$/);
            if (!probe || written.has('/artifacts/runtime-check.txt')) throw new Error('Managed probe was not staged safely');
            // Simulate only the native agent's explicit Bash dispatch; never evaluate a guest script on the host.
            await files.write('/artifacts/runtime-check.txt', probe[1]!);
            options?.onStdout?.('{"type":"result","subtype":"success","is_error":false,"result":"checked"}\n');
            return { exitCode: 0, stdout: '', stderr: '' };
          }
          const selectedInstructions = written.get('/workspace/CLAUDE.md') ?? '';
          const marker = 'S4A_HARNESS_ONLY_7B781BAC';
          const source = [...written.entries()].find(([path, content]) => path.endsWith('/source/SKILL.md') && content.includes(marker));
          if (process.env.S4A_PERSONAL_LOCAL === '1' && source && selectedInstructions.includes(source[0])) {
            if (prompt.includes(marker)) throw new Error('Harness marker leaked into the task prompt');
            await files.write('/artifacts/runtime-proof.txt', 's4a-selected-source-ok');
            options?.onStdout?.('{"type":"result","subtype":"success","is_error":false,"result":"done"}\n');
            return { exitCode: 0, stdout: '', stderr: '' };
          }
          if (process.env.S4A_PERSONAL_LOCAL === '1') throw new Error('Selected source was not staged into Claude context');
          if (!s3) await new Promise<void>((resolve) => pending.add(resolve));
          const result = `Демо-результат для задачи: ${prompt.split('\n')[0] ?? ''}`;
          await files.write('/artifacts/result.md', `# Демо-результат\n\n${result}\n`);
          options?.onStdout?.(JSON.stringify({ type: 'result', subtype: 'success', is_error: false, result }) + '\n');
          return { exitCode: 0, stdout: '', stderr: '' };
        }
        if (command.startsWith('find /artifacts')) return { exitCode: 0, stdout: [...written.entries()]
          .filter(([path]) => path.startsWith('/artifacts/')).map(([path, content]) => `${path}\t${Buffer.byteLength(content)}\n`).join(''), stderr: '' };
        if (command.startsWith('base64 -w0')) {
          const path = command.match(/'([^']+)'$/)?.[1];
          if (!path || !written.has(path)) return { exitCode: 1, stdout: '', stderr: 'missing artifact' };
          return { exitCode: 0, stdout: Buffer.from(written.get(path)!).toString('base64'), stderr: '' };
        }
        return sandbox.commands.run(command, options);
      } },
      kill: async () => { s3Stats.kills++; await sandbox.kill(); } };
  }, async killById() { s3Stats.kills++; } };
  const s3 = process.env.S3_E2E === '1';
  const app = await createApp({ mode: 'live', sandboxFactory: s3Factory,
    testPreparation: { config: { asset: s3Asset, maxMs: 900000, reason: null },
      assetControl: { getTags: async () => [{ tag: `build-${s3Asset.expectedBuildId}`, buildId: s3Asset.expectedBuildId }],
        getBuildStatus: async () => ({ templateID: s3Asset.expectedTemplateId, buildID: s3Asset.expectedBuildId, status: 'ready' }) } },
    publicGitTransportFactory: (hosts) => new ExternalSourceFetch(hosts, {
    resolve: async () => [{ address: '8.8.8.8', family: 4 }],
    connect: async (url) => {
      const path = url.toString();
      if (path === 'https://api.github.com/repos/fixture/s2-source') return { status: 200, headers: {}, body: Buffer.from(JSON.stringify({ default_branch: 'main' })) };
      if (['main', 'v1'].some((ref) => path === `https://api.github.com/repos/fixture/s2-source/commits/${ref}`)) return { status: 200, headers: {}, body: Buffer.from(JSON.stringify({ sha: fixtureCommit })) };
      if (path === `https://codeload.github.com/fixture/s2-source/zip/${fixtureCommit}`) return { status: 200, headers: {}, body: archive };
      return { status: 404, headers: {}, body: Buffer.alloc(0) };
    },
  }) });
  app.get('/__e2e/s3-stats', async () => s3Stats);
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
