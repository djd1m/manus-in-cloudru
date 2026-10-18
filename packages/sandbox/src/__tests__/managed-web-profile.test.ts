import { expect, test } from 'vitest';
import { applyManagedWebProfile } from '../managed-web-profile.js';
import { guardCodexProfile, parseManagedCodexConfig } from '../codex-profile-guard.js';
import { guardOpenCodeProfile } from '../opencode-profile-guard.js';
import { guardHermesProfile } from '../hermes-profile-guard.js';
import type { E2BSandbox } from '../sandbox-manager.js';

const model = 'MiniMaxAI/MiniMax-M2.5';
const base = 'https://foundation-models.api.cloud.ru/v1';
const endpoint = 'http://127.0.0.1:23456/mcp';
const root = '/home/user/.local/share/e2b-agent';
const identity = (runtime: string) => JSON.stringify({ runtime, model, base, context: '196608' });

function fixture(): { sandbox: E2BSandbox; files: Map<string, string> } {
  const files = new Map<string, string>([
    [`${root}/codex/config.toml`, 'model = "fm-agent"\nmodel_provider = "cloudru_fm"\n[model_providers.cloudru_fm]\nname = "Cloud.ru FM via local gateway"\nbase_url = "http://127.0.0.1:4000/v1"\nenv_key = "FM_GATEWAY_KEY"\nwire_api = "responses"\nrequires_openai_auth = false\nsupports_websockets = false\n'],
    [`${root}/codex/gateway.yaml`, JSON.stringify({ model_list: [{ model_name: 'fm-agent', litellm_params: {
      model: `openai/${model}`, api_base: base, api_key: 'os.environ/FM_API_KEY', use_chat_completions_api: true } }],
      general_settings: { master_key: 'os.environ/FM_GATEWAY_KEY' } })],
    [`${root}/codex/profile.json`, identity('codex')],
    [`${root}/codex/runtime-env.json`, JSON.stringify({ CODEX_HOME: `${root}/codex` })],
    [`${root}/opencode/opencode.json`, JSON.stringify({ $schema: 'https://opencode.ai/config.json', model: `cloudru_fm/${model}`,
      provider: { cloudru_fm: { npm: '@ai-sdk/openai-compatible', name: 'Cloud.ru FM',
        options: { baseURL: base, apiKey: '{env:FM_API_KEY}' }, models: { [model]: { name: model, limit: { context: 196608, output: 32000 } } } } },
      shell: '/bin/bash', permission: { bash: 'allow', read: 'allow', edit: 'allow',
        external_directory: { '/workspace/**': 'allow', '/artifacts/**': 'allow' }, webfetch: 'deny', websearch: 'deny' } })],
    [`${root}/opencode/profile.json`, identity('opencode')],
    [`${root}/opencode/runtime-env.json`, JSON.stringify({ OPENCODE_CONFIG: `${root}/opencode/opencode.json`,
      OPENCODE_DISABLE_EXTERNAL_SKILLS: '1', OPENCODE_DISABLE_DEFAULT_PLUGINS: '1', OPENCODE_DISABLE_MODELS_FETCH: '1' })],
    [`${root}/hermes/config.yaml`, JSON.stringify({ providers: { cloudru_fm: { api: base, key_env: 'FM_API_KEY', transport: 'chat_completions',
      context_length: 196608, discover_models: false } }, model: { provider: 'custom:cloudru_fm', default: model },
      terminal: { backend: 'local' }, agent: { disabled_toolsets: ['web', 'search'], system_prompt: 'Preserve recipe guidance' } })],
    [`${root}/hermes/profile.json`, identity('hermes')],
    [`${root}/hermes/runtime-env.json`, JSON.stringify({ HERMES_HOME: `${root}/hermes` })],
  ]);
  const sandbox: E2BSandbox = { files: {
    read: async (path) => { const value = files.get(path); if (value === undefined) throw new Error(`missing ${path}`); return value; },
    write: async (path, content) => { files.set(path, String(content)); },
  }, commands: { run: async (command) => ({ exitCode: command.includes('/.codex/config.toml') ? 2 : 0,
    stdout: command.includes('base64,json,os,stat,sys') ? '[]' : '', stderr: '' }) }, kill: async () => {} };
  return { sandbox, files };
}

test('injects owned native web without replacing source or provider and rechecks effective profiles', async () => {
  for (const runtime of ['codex', 'opencode', 'hermes'] as const) {
    const { sandbox, files } = fixture();
    const deadline = Date.now() + 10000;
    await applyManagedWebProfile(sandbox, runtime, endpoint, '/workspace', model, 196608, deadline);
    if (runtime === 'codex') {
      await expect(guardCodexProfile(sandbox, '/workspace', model, 196608, deadline, endpoint)).resolves.toBeUndefined();
      const serialized = files.get(`${root}/codex/config.toml`)!;
      expect(serialized).toContain('[mcp_servers.manus_web.tools.search]');
      expect(serialized).toContain('[mcp_servers.manus_web.tools.fetch_content]');
      expect((parseManagedCodexConfig(serialized).mcp_servers as Record<string, any>).manus_web.tools)
        .toEqual({ search: { approval_mode: 'approve' }, fetch_content: { approval_mode: 'approve' } });
      files.set(`${root}/codex/config.toml`, files.get(`${root}/codex/config.toml`)!.replace('required = true', 'required = false'));
      await expect(guardCodexProfile(sandbox, '/workspace', model, 196608, deadline, endpoint)).rejects.toThrow();
    } else if (runtime === 'opencode') {
      await expect(guardOpenCodeProfile(sandbox, '/workspace', model, deadline, endpoint)).resolves.toBeUndefined();
      files.set(`${root}/opencode/opencode.json`, files.get(`${root}/opencode/opencode.json`)!.replace('"oauth": false', '"oauth": true'));
      await expect(guardOpenCodeProfile(sandbox, '/workspace', model, deadline, endpoint)).rejects.toThrow();
    } else {
      await expect(guardHermesProfile(sandbox, '/workspace', model, 196608, deadline, {}, endpoint)).resolves.toBe('Preserve recipe guidance\n\n');
      files.set(`${root}/hermes/config.yaml`, files.get(`${root}/hermes/config.yaml`)!.replace('"resources": false', '"resources": true'));
      await expect(guardHermesProfile(sandbox, '/workspace', model, 196608, deadline, {}, endpoint)).rejects.toThrow();
    }
    expect([...files.values()].join('\n')).not.toContain('tinyfish-secret-sentinel');
  }
});

test('serializes accepted TOML and JSONC grammar through the guarded managed profiles', async () => {
  const codex = fixture();
  codex.files.set(`${root}/codex/config.toml`, codex.files.get(`${root}/codex/config.toml`)!
    .replace('model_provider = "cloudru_fm"', "model_provider='cloudru_fm'"));
  await applyManagedWebProfile(codex.sandbox, 'codex', endpoint, '/workspace', model, 196608, Date.now() + 10000);
  await expect(guardCodexProfile(codex.sandbox, '/workspace', model, 196608, Date.now() + 10000, endpoint)).resolves.toBeUndefined();
  const opencode = fixture();
  opencode.files.set(`${root}/opencode/opencode.json`, `// selected comments\n${opencode.files.get(`${root}/opencode/opencode.json`)!.replace(/}\s*$/, ',}')}`);
  await applyManagedWebProfile(opencode.sandbox, 'opencode', endpoint, '/workspace', model, 196608, Date.now() + 10000);
  await expect(guardOpenCodeProfile(opencode.sandbox, '/workspace', model, Date.now() + 10000, endpoint)).resolves.toBeUndefined();
});

test('rejects conflicting or duplicate managed keys before injection', async () => {
  const codex = fixture();
  codex.files.set(`${root}/codex/config.toml`, `${codex.files.get(`${root}/codex/config.toml`)}\n[mcp_servers.foreign]\nurl = "https://example.org/mcp"\n`);
  await expect(applyManagedWebProfile(codex.sandbox, 'codex', endpoint, '/workspace', model, 196608, Date.now() + 10000)).rejects.toThrow();
  const duplicate = fixture();
  duplicate.files.set(`${root}/codex/config.toml`, `model = 'other'\n${duplicate.files.get(`${root}/codex/config.toml`)}`);
  await expect(applyManagedWebProfile(duplicate.sandbox, 'codex', endpoint, '/workspace', model, 196608, Date.now() + 10000)).rejects.toThrow();
  const opencode = fixture();
  opencode.files.set(`${root}/opencode/opencode.json`, opencode.files.get(`${root}/opencode/opencode.json`)!.replace('"model":', '"mcp":{},"model":'));
  await expect(applyManagedWebProfile(opencode.sandbox, 'opencode', endpoint, '/workspace', model, 196608, Date.now() + 10000)).rejects.toThrow();
});
