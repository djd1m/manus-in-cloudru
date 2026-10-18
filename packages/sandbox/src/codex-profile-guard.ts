import { parse } from 'smol-toml';
import type { E2BSandbox } from './sandbox-manager.js';
import { withinDeadline } from './deadline.js';

const root = '/home/user/.local/share/e2b-agent/codex';
const quote = (value: string) => "'" + value.replaceAll("'", "'\\''") + "'";
const expectedProvider = {
  name: 'Cloud.ru FM via local gateway', base_url: 'http://127.0.0.1:4000/v1',
  env_key: 'FM_GATEWAY_KEY', wire_api: 'responses', requires_openai_auth: false, supports_websockets: false,
};
function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Unsafe Codex configuration');
  return value as Record<string, unknown>;
}
export function parseManagedCodexConfig(raw: string): Record<string, unknown> {
  if (Buffer.byteLength(raw) > 65536) throw new Error('Codex configuration too large');
  return object(parse(raw));
}
function allowedAdditions(doc: Record<string, unknown>) {
  // The pinned CLI accepts native skills from the selected source tree. No
  // plugin/MCP/alternate credential mechanism is admitted by this slice.
  const blocked = ['model', 'model_provider', 'model_providers', 'profile', 'profiles',
    'approval_policy', 'sandbox_mode', 'sandbox_workspace_write', 'mcp_servers',
    'experimental', 'features', 'web_search', 'tools', 'providers', 'auth', 'login'];
  if (blocked.some((key) => key in doc) || Object.keys(doc).some((key) => key !== 'skills'))
    throw new Error('Project Codex configuration can override managed runtime');
  if ('skills' in doc) {
    const skills = object(doc.skills);
    if (Object.keys(skills).some((key) => key !== 'config')) throw new Error('Unsupported Codex skills configuration');
    if ('config' in skills && (!Array.isArray(skills.config) || skills.config.length !== 0)) throw new Error('Unmanaged Codex skill configuration');
  }
}

export function validateCodexProfile(configToml: string, gatewayJson: string, markerJson: string,
  runtimeEnvJson: string, model: string, context: number, activeLayers: string[] = [], endpoint?: string) {
  const doc = parseManagedCodexConfig(configToml);
  if (doc.model !== 'fm-agent' || doc.model_provider !== 'cloudru_fm') throw new Error('Codex model changed');
  const providers = object(doc.model_providers);
  if (Object.keys(providers).length !== 1 || JSON.stringify(object(providers.cloudru_fm)) !== JSON.stringify(expectedProvider))
    throw new Error('Codex provider changed');
  for (const key of Object.keys(doc)) if (!['model', 'model_provider', 'model_providers', 'skills', ...(endpoint ? ['mcp_servers', 'web_search'] : [])].includes(key))
    throw new Error('Unsupported managed Codex override');
  if (endpoint && doc.web_search !== 'disabled') throw new Error('Codex native web search changed');
  if (endpoint && (Object.keys(object(doc.mcp_servers)).length !== 1
    || !Object.hasOwn(object(doc.mcp_servers), 'manus_web')
    || JSON.stringify(object(object(doc.mcp_servers).manus_web)) !== JSON.stringify({
    url: endpoint, enabled: true, required: true, enabled_tools: ['search', 'fetch_content'],
    startup_timeout_sec: 10, tool_timeout_sec: 30,
    tools: { search: { approval_mode: 'approve' }, fetch_content: { approval_mode: 'approve' } },
  }))) throw new Error('Codex managed web changed');
  if ('skills' in doc) allowedAdditions({ skills: doc.skills });
  const marker = object(JSON.parse(markerJson));
  if (JSON.stringify(marker) !== JSON.stringify({ runtime: 'codex', model,
    base: 'https://foundation-models.api.cloud.ru/v1', context: String(context) })) throw new Error('Codex profile identity changed');
  const env = object(JSON.parse(runtimeEnvJson));
  if (JSON.stringify(env) !== JSON.stringify({ CODEX_HOME: root })) throw new Error('Codex home changed');
  const gateway = object(JSON.parse(gatewayJson));
  const modelList = gateway.model_list;
  const entry = Array.isArray(modelList) && modelList.length === 1 ? object(modelList[0]) : null;
  const params = entry ? object(entry.litellm_params) : null;
  if (!entry || entry.model_name !== 'fm-agent' || !params ||
    JSON.stringify(params) !== JSON.stringify({ model: 'openai/' + model,
      api_base: 'https://foundation-models.api.cloud.ru/v1', api_key: 'os.environ/FM_API_KEY', use_chat_completions_api: true }) ||
    JSON.stringify(gateway.general_settings) !== JSON.stringify({ master_key: 'os.environ/FM_GATEWAY_KEY' }) || Object.keys(gateway).length !== 2)
    throw new Error('Codex gateway changed');
  for (const layer of activeLayers) allowedAdditions(parseManagedCodexConfig(layer));
}

export async function guardCodexProfile(sandbox: E2BSandbox, cwd: string, model: string, context: number, deadlineAt: number, endpoint?: string) {
  if (cwd !== '/workspace' && !cwd.startsWith('/workspace/')) throw new Error('Invalid Codex cwd');
  const paths = ['/workspace', ...cwd.slice('/workspace/'.length).split('/').filter(Boolean)
    .reduce<string[]>((all, part) => [...all, `${all.at(-1) ?? '/workspace'}/${part}`], [])];
  const layers: string[] = [];
  for (const directory of paths) {
    const path = `${directory}/.codex/config.toml`;
    const check = await withinDeadline(() => sandbox.commands.run(`test ! -L ${quote(`${directory}/.codex`)} && if test -e ${quote(path)} || test -L ${quote(path)}; then test -f ${quote(path)} && test ! -L ${quote(path)} && test "$(stat -c %s ${quote(path)})" -le 65536; else exit 2; fi`,
      { timeoutMs: Math.max(1, deadlineAt - Date.now()) }), deadlineAt);
    if (check.exitCode === 2) continue;
    if (check.exitCode !== 0) throw new Error('Unsafe project Codex layer');
    layers.push(await withinDeadline(() => sandbox.files.read(path), deadlineAt));
  }
  const [config, gateway, marker, env] = await Promise.all([
    'config.toml', 'gateway.yaml', 'profile.json', 'runtime-env.json',
  ].map(async (name) => {
    const path = `${root}/${name}`;
    const check = await withinDeadline(() => sandbox.commands.run(`test -f ${quote(path)} && test ! -L ${quote(path)} && test "$(stat -c %s ${quote(path)})" -le 65536`,
      { timeoutMs: Math.max(1, deadlineAt - Date.now()) }), deadlineAt);
    if (check.exitCode !== 0) throw new Error('Unsafe managed Codex file');
    return withinDeadline(() => sandbox.files.read(path), deadlineAt);
  }));
  validateCodexProfile(config, gateway, marker, env, model, context, layers, endpoint);
}
