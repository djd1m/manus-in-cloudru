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
  it('rejects changed managed configuration before FM delivery', () => {
    const endpoint = 'http://127.0.0.1:23456/mcp';
    const managed = `${toml.replace('model_provider = "cloudru_fm"', 'model_provider = "cloudru_fm"\nweb_search = "disabled"')}\n[mcp_servers.manus_web]\nurl = "${endpoint}"\nenabled = true\nrequired = true\nenabled_tools = ["search", "fetch_content"]\nstartup_timeout_sec = 10\ntool_timeout_sec = 30\n[mcp_servers.manus_web.tools.search]\napproval_mode = "approve"\n[mcp_servers.manus_web.tools.fetch_content]\napproval_mode = "approve"\n`;
    const validate = (value: string, layers: string[] = []) => validateCodexProfile(value, gateway, marker, env, model, 196608, layers, endpoint);
    expect(() => validate(managed)).not.toThrow();
    expect(() => validate(managed.replace(endpoint, 'http://127.0.0.1:23457/mcp'))).toThrow();
    expect(() => validate(managed.replace('"fetch_content"]', '"fetch_content", "browser"]'))).toThrow();
    expect(() => validate(managed.replace('required = true', 'required = false'))).toThrow();
    expect(() => validate(managed.replace('web_search = "disabled"', 'web_search = "live"'))).toThrow();
    expect(() => validate(managed + '\n[mcp_servers.foreign]\nurl = "https://example.org/mcp"\n')).toThrow('Codex managed web changed');
    expect(() => validate(managed.replace('[mcp_servers.manus_web.tools.search]\napproval_mode = "approve"\n', ''))).toThrow();
    expect(() => validate(managed.replace('approval_mode = "approve"', 'approval_mode = "prompt"'))).toThrow();
    expect(() => validate(managed.replace('approval_mode = "approve"', 'approval_mode = "auto"'))).toThrow();
    expect(() => validate(managed.replace('approval_mode = "approve"', 'approval_mode = "writes"'))).toThrow();
    expect(() => validate(managed.replace('tool_timeout_sec = 30', 'tool_timeout_sec = 30\ndefault_tools_approval_mode = "approve"'))).toThrow();
    expect(() => validate(managed + '\n[mcp_servers.manus_web.tools.browser]\napproval_mode = "approve"\n')).toThrow();
    expect(() => validate(managed + '\n[mcp_servers.manus_web.tools."*"]\napproval_mode = "approve"\n')).toThrow();
    expect(() => validate(managed, ['[mcp_servers.manus_web.tools.search]\napproval_mode = "approve"'])).toThrow();
    const compact = `${toml.replace('model_provider = "cloudru_fm"', 'model_provider = "cloudru_fm"\nweb_search = "disabled"')}\n[mcp_servers.manus_web]\nurl='${endpoint}'\nenabled=true\nrequired=true\nenabled_tools=['search','fetch_content']\nstartup_timeout_sec=10\ntool_timeout_sec=30\ntools={search={approval_mode='approve'},fetch_content={approval_mode='approve'}}\n`;
    expect(() => validate(compact)).not.toThrow();
  });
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
