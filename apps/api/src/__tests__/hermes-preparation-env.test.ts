import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HarnessValidationService } from '../services/harness-validation.js';
import { helperDigest } from '@manusru/sandbox';

const preparation = vi.hoisted(() => ({ env: {} as Record<string, string>, commands: [] as string[] }));
vi.mock('@manusru/sandbox', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@manusru/sandbox')>();
  return { ...actual,
    runPreparation: vi.fn(async () => ({ exitCode: 0, step: 1, log: '', truncated: false, cwd: '/workspace/qa', env: preparation.env })),
    ensureWorkspacePaths: vi.fn(async () => {}),
    stageHermesSelectedSkill: vi.fn(async () => {}),
    observeHermesExecutable: vi.fn(async () => ({ path: '/usr/bin/hermes', sha256: 'a'.repeat(64) })) };
});
vi.mock('../services/e2b-asset-observer.js', () => ({
  observeAssetControl: vi.fn(async () => {}), observeGuest: vi.fn(async () => {})
}));

const model = 'MiniMaxAI/MiniMax-M2.5';
const base = 'https://foundation-models.api.cloud.ru/v1';
const home = '/home/user/.local/share/e2b-agent/hermes';
const asset = { selector: 'hermes-template:build-00000000-0000-4000-8000-000000000000', helperSha256: helperDigest() };
const profile = { providers: { cloudru_fm: { api: base, key_env: 'FM_API_KEY', transport: 'chat_completions', context_length: 196608,
  discover_models: false } }, model: { provider: 'custom:cloudru_fm', default: model }, terminal: { backend: 'local', cwd: '.' },
  agent: { disabled_toolsets: ['web', 'search'] } };
const values: Record<string, string> = {
  [`${home}/config.yaml`]: JSON.stringify(profile), [`${home}/profile.json`]: JSON.stringify({ runtime: 'hermes', model, base, context: '196608' }),
  [`${home}/runtime-env.json`]: JSON.stringify({ HERMES_HOME: home })
};

async function validation(env: Record<string, string>, managedConfig = '') {
  preparation.env = env;
  preparation.commands = [];
  const row = { id: 'job', status: 'queued', kind: 'preparation', expectedConfig: { recipe: { schemaVersion: 1, steps: ['export TEST_VALUE=fixture'],
    cwd: '/workspace/qa', timeoutMs: 300000 }, asset, modelId: model, runtimeId: 'hermes' },
    deadlineAt: new Date(Date.now() + 30000), harnessRevisionId: 'revision', userId: 'owner',
    cleanupState: 'not_needed', cleanupAttemptCount: 0, cleanupNextAttemptAt: null, cancelRequestedAt: null,
    currentStep: 0, logCursor: 0, exitCode: null };
  const db = { harnessValidation: {
    findUniqueOrThrow: async () => row,
    updateMany: async ({ data }: { data: Record<string, unknown> }) => { Object.assign(row, data); return { count: 1 }; },
    update: async ({ data }: { data: Record<string, unknown> }) => { Object.assign(row, data); return row; },
    findUnique: async () => row
  }, harnessRevision: { findUniqueOrThrow: async () => ({ source: null, selectedSourceEntries: [] }) } };
  let kills = 0;
  const written = new Map<string, string>();
  const sandbox = { sandboxId: 'synthetic-hermes', kill: async () => { kills++; },
    files: { write: async (path: string, value: string) => { written.set(path, value); },
      read: async (path: string) => path === '/etc/hermes/config.yaml' ? managedConfig : written.get(path) ?? values[path] ?? '' },
    commands: { run: async (command: string) => { preparation.commands.push(command);
      return { exitCode: 0, stdout: managedConfig && command.includes('chr(10).join') ? '/etc/hermes/config.yaml\n'
        : managedConfig && command.includes("print('managed')") ? 'managed\n' : '', stderr: '' }; } } };
  const service = new HarnessValidationService(db as never, { create: async () => sandbox } as never,
    {} as never, { asset, maxMs: 300000, reason: null } as never);
  await (service as unknown as { run(id: string): Promise<void> }).run(row.id);
  return { row, kills, written };
}

describe('Hermes preparation validation uses the actual handoff environment', () => {
  beforeEach(() => { preparation.commands = []; });
  it('fails and confirms cleanup when the recipe redirects terminal cwd', async () => {
    const { row, kills } = await validation({ TERMINAL_CWD: '/tmp', PATH: '/workspace/bin:/usr/bin' });
    expect(row).toMatchObject({ status: 'failed', cleanupState: 'confirmed' });
    expect(kills).toBe(1);
    expect(preparation.commands.some((command) => command.includes('/usr/bin/python3 -c'))).toBe(false);
  });
  it.each(['.', '/workspace/qa'])('accepts compatible cwd %s and ordinary env', async (cwd) => {
    const { row, kills, written } = await validation({ TERMINAL_CWD: cwd, PATH: '/workspace/bin:/usr/bin', ORDINARY: 'retained' });
    expect(row).toMatchObject({ status: 'succeeded', cleanupState: 'confirmed' });
    expect(kills).toBe(1);
    expect(written.get(`${home}/manus-path-restore.sh`)).toBe("export PATH='/workspace/bin:/usr/bin'\n");
    expect(written.get(`${home}/config.yaml`)).not.toContain('ORDINARY');
    expect(preparation.commands.some((command) => command.includes('/usr/bin/python3 -c'))).toBe(true);
  });
  it('fails and confirms cleanup if a managed overlay controls the final init sequence', async () => {
    const { row, kills, written } = await validation({ PATH: '/workspace/bin:/usr/bin', ORDINARY: 'retained' },
      'terminal:\n  shell_init_files:\n    - /home/user/.profile\n');
    expect(row).toMatchObject({ status: 'failed', cleanupState: 'confirmed' });
    expect(kills).toBe(1);
    expect(written.has(`${home}/manus-path-restore.sh`)).toBe(false);
  });
});
