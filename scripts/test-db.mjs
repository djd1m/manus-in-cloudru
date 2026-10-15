import { spawnSync } from 'node:child_process';

const configured = process.env.DATABASE_URL;
if (!configured) throw new Error('DATABASE_URL is required in root .env');
const url = new URL(configured);
if (!['127.0.0.1', 'localhost'].includes(url.hostname) || !['55432', '55433'].includes(url.port)) {
  throw new Error('DB integration tests require local PostgreSQL on port 55432 or 55433');
}
url.pathname = '/manusru_e2e';
const env = { ...process.env, DATABASE_URL: url.toString(), NODE_ENV: 'test', RUN_DB_TESTS: '1' };

function run(command, args) {
  const result = spawnSync(command, args, { cwd: process.cwd(), env, stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status || 1);
}

run(process.execPath, ['node_modules/prisma/build/index.js', 'generate', '--schema', 'packages/db/prisma/schema.prisma']);
run('npm', ['run', 'build:db']);
run(process.execPath, ['node_modules/prisma/build/index.js', 'migrate', 'deploy', '--schema', 'packages/db/prisma/schema.prisma']);
// DB spec files share one isolated database. Keep concurrency inside each file,
// while serializing files so cleanup in one spec cannot race another spec.
for (const file of ['fm-settings-db.test.ts', 'harness-selection.test.ts', 'harness-library.test.ts',
  'harness-http-db.test.ts', 'harness-import-db.test.ts', 'harness-validation-db.test.ts',
  'personal-runtime-validation.test.ts', 'personal-runtime-validation-db.test.ts',
  'runtime-launch.test.ts', 'runtime-settings-db.test.ts', 'codex-runtime-db.test.ts', 'opencode-runtime-db.test.ts', 'hermes-runtime-db.test.ts',
  'web-budget-db.test.ts', 'web-capability-db.test.ts', 'web-capability-races-db.test.ts']) {
  run('npm', ['run', 'test', '-w', '@manusru/api', '--', file]);
}
