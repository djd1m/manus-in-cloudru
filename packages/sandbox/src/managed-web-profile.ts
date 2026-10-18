import { parseDocument } from 'yaml';
import { stringify } from 'smol-toml';
import type { E2BSandbox } from './sandbox-manager.js';
import { withinDeadline } from './deadline.js';
import { guardCodexProfile, parseManagedCodexConfig } from './codex-profile-guard.js';
import { guardOpenCodeProfile, parseManagedOpenCodeConfig } from './opencode-profile-guard.js';
import { guardHermesProfile } from './hermes-profile-guard.js';

const roots = {
  codex: '/home/user/.local/share/e2b-agent/codex/config.toml',
  opencode: '/home/user/.local/share/e2b-agent/opencode/opencode.json',
  hermes: '/home/user/.local/share/e2b-agent/hermes/config.yaml',
} as const;
type Runtime = keyof typeof roots;

/** Extend the already guarded managed profile with the one owned loopback server. */
export async function applyManagedWebProfile(sandbox: E2BSandbox, runtime: Runtime, endpoint: string,
  cwd: string, model: string, context: number, deadlineAt: number, env?: Record<string, string>) {
  if (!/^http:\/\/127\.0\.0\.1:[0-9]{4,5}\/mcp$/.test(endpoint)) throw new Error('Invalid managed web endpoint');
  if (runtime === 'codex') await guardCodexProfile(sandbox, cwd, model, context, deadlineAt);
  if (runtime === 'opencode') await guardOpenCodeProfile(sandbox, cwd, model, deadlineAt);
  if (runtime === 'hermes') await guardHermesProfile(sandbox, cwd, model, context, deadlineAt, env);
  const path = roots[runtime];
  const original = await withinDeadline(() => sandbox.files.read(path), deadlineAt);
  let result: string;
  if (runtime === 'codex') {
    const doc = parseManagedCodexConfig(original);
    doc.web_search = 'disabled';
    doc.mcp_servers = { manus_web: { url: endpoint, enabled: true, required: true,
      enabled_tools: ['search', 'fetch_content'], startup_timeout_sec: 10, tool_timeout_sec: 30,
      tools: { search: { approval_mode: 'approve' }, fetch_content: { approval_mode: 'approve' } } } };
    result = stringify(doc) + '\n';
  } else if (runtime === 'opencode') {
    const doc = parseManagedOpenCodeConfig(original);
    const permission = doc.permission as Record<string, unknown>;
    doc.mcp = { manus_web: { type: 'remote', url: endpoint, enabled: true, oauth: false, timeout: 30000 } };
    doc.permission = { ...permission, manus_web_search: 'allow', manus_web_fetch_content: 'allow' };
    result = JSON.stringify(doc, null, 2) + '\n';
  } else {
    const parsed = parseDocument(original, { uniqueKeys: true, strict: true });
    if (parsed.errors.length || parsed.warnings.length) throw new Error('Unsafe Hermes managed config');
    const doc = parsed.toJS({ maxAliasCount: 0 }) as Record<string, unknown>;
    doc.mcp_servers = { manus_web: { url: endpoint,
      tools: { include: ['search', 'fetch_content'], resources: false, prompts: false } } };
    result = JSON.stringify(doc, null, 2) + '\n';
  }
  await withinDeadline(() => sandbox.files.write(path, result), deadlineAt);
}
