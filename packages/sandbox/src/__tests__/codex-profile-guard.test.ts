import { describe, expect, it } from 'vitest';
import { validateCodexProfile } from '../codex-profile-guard.js';

const model = 'MiniMaxAI/MiniMax-M2.5';
const toml = 'model = "fm-agent"\nmodel_provider = "cloudru_fm"\n[model_providers.cloudru_fm]\nname = "Cloud.ru FM via local gateway"\nbase_url = "http://127.0.0.1:4000/v1"\nenv_key = "FM_GATEWAY_KEY"\nwire_api = "responses"\nrequires_openai_auth = false\nsupports_websockets = false\n';
const gateway = JSON.stringify({ model_list: [{ model_name: 'fm-agent', litellm_params: {
  model: `openai/${model}`, api_base: 'https://foundation-models.api.cloud.ru/v1', api_key: 'os.environ/FM_API_KEY', use_chat_completions_api: true,
} }], general_settings: { master_key: 'os.environ/FM_GATEWAY_KEY' } });
const marker = JSON.stringify({ runtime: 'codex', model, base: 'https://foundation-models.api.cloud.ru/v1', context: '196608' });
const env = JSON.stringify({ CODEX_HOME: '/home/user/.local/share/e2b-agent/codex' });
const check = (config = toml, layers: string[] = []) => validateCodexProfile(config, gateway, marker, env, model, 196608, layers);
describe('Codex managed configuration authority', () => {
  it('accepts the observed managed provider and an additive skill layer', () => {
    expect(() => check(toml, ['[skills]\nconfig = []\n'])).not.toThrow();
  });
  it('refuses project and profile provider overrides', () => {
    expect(() => check(toml, ['model_provider = "other"'])).toThrow();
    expect(() => check(toml, ['[profiles.other]\nmodel = "other"'])).toThrow();
    expect(() => check(toml.replace('127.0.0.1', '0.0.0.0'))).toThrow();
  });
  it.each([
    'allow_login_shell = true',
    '[features]\nshell_snapshot = true',
    '[features]\nshell_snapshot_v2 = true',
    '[shell_environment_policy]\ninherit = "all"',
  ])('refuses a recipe project layer changing native shell authority: %s', (layer) => {
    expect(() => check(toml, [layer])).toThrow('Project Codex configuration can override managed runtime');
    expect(() => check(`${layer}\n${toml}`)).toThrow();
  });
  it('refuses malformed and oversized TOML', () => {
    expect(() => check(toml, ['['])) .toThrow();
    expect(() => check(toml + ' '.repeat(70000))).toThrow();
  });
});
