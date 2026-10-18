import { spawn, spawnSync, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { createApp } from '../apps/api/src/app.js';
import { demoSandboxFactory } from '../packages/sandbox/src/demo-sandbox.js';
import type { E2BSandboxFactory } from '../packages/sandbox/src/sandbox-manager.js';
import { ExternalSourceFetch } from '../apps/api/src/services/external-source-fetch.js';
import yazl from 'yazl';
import { helperDigest } from '../packages/sandbox/src/harness-preparation.js';
import { PrismaClient } from '@manusru/db';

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
  let failNextHermesCheck = false;
  const s3Asset = { identityKind: 'operator-observed-build-v1' as const, expectedTemplateId: 'fixture-template',
    expectedBuildId: '00000000-0000-4000-8000-000000000000', selector: 'fixture-template:build-00000000-0000-4000-8000-000000000000',
    operatorAssetRevision: 'fixture-v1', cliVersion: '2.1.296', profileSchemaVersion: 1 as const,
    launcherSha256: 'a'.repeat(64), configuratorSha256: 'b'.repeat(64), helperSha256: helperDigest(), imageDigest: null };
  const codexAsset = { ...s3Asset, expectedTemplateId: 'fixture-codex',
    selector: 'fixture-codex:build-00000000-0000-4000-8000-000000000000', cliVersion: '0.162.1' };
  const opencodeAsset = { ...s3Asset, expectedTemplateId: 'fixture-opencode',
    selector: 'fixture-opencode:build-00000000-0000-4000-8000-000000000000', cliVersion: '1.18.35' };
  // Synthetic local browser fixture only; this marker never qualifies a native E2B image.
  const hermesAsset = { ...s3Asset, expectedTemplateId: 'fixture-hermes',
    selector: 'fixture-hermes:build-00000000-0000-4000-8000-000000000000', cliVersion: 'Hermes Agent vunknown (2026.9.24)',
    ...(process.env.S5B_MCP_E2E === '1' ? { webMcpClientQualification: { lockSha256: '1'.repeat(64),
      projectSha256: '2'.repeat(64), parentImageDigest: `sha256:${'3'.repeat(64)}`, patchSha256: '4'.repeat(64) } } : {}) };
  const hermesQualification = hermesAsset.webMcpClientQualification;
  const s3Stats = { creates: 0, kills: 0, preparationRuns: 0, agentRuns: 0, codexAgentRuns: 0, opencodeAgentRuns: 0, hermesAgentRuns: 0, claudeAgentRuns: 0, codexSkillStages: 0, opencodeSkillStages: 0, hermesSkillStages: 0 };
  const scanOpenCodeSkills = (command: string, written: Map<string, string>) => {
    const args = / '(\[[^\n]*\])' '([^']+)'$/.exec(command);
    if (!args) throw new Error('OpenCode skill scan arguments missing');
    const roots = JSON.parse(args[1]!) as string[];
    const active = roots.map((root) => {
      const files = [...written.entries()].filter(([path]) => path.startsWith(`${root}/`));
      if (!files.length) return null;
      const entries = new Set<string>();
      const markers: string[] = [];
      for (const [path, content] of files) {
        const parts = path.slice(root.length + 1).split('/');
        for (let i = 1; i <= parts.length; i++) entries.add(parts.slice(0, i).join('/'));
        if (parts.at(-1) === 'SKILL.md') markers.push(Buffer.from(content, 'utf8').subarray(0, 8200).toString('utf8'));
      }
      return { root, entryCount: 1 + entries.size, markers };
    }).filter((value) => value !== null);
    if (active.length > 1) return { exitCode: 8, stderr: 'multiple active OpenCode skill roots', stdout: '' };
    const observed = active[0];
    if (observed && observed.entryCount > 1000) return { exitCode: 7, stderr: 'OpenCode skill budget exceeded', stdout: '' };
    return { exitCode: 0, stderr: '', stdout: JSON.stringify({ activeRoot: observed?.root ?? null,
      entryCount: observed?.entryCount ?? 0, markers: observed?.markers ?? [] }) };
  };
  const s3Factory: E2BSandboxFactory = { async create(selector, opts) {
    if (Object.keys(opts.envs).length) throw new Error('S3 fixture must create keylessly');
    s3Stats.creates++;
    const nativeAsset = selector === codexAsset.selector ? codexAsset : selector === opencodeAsset.selector ? opencodeAsset : selector === hermesAsset.selector ? hermesAsset : s3Asset;
    const sandbox = await demoSandboxFactory.create('fixture', opts);
    let killed = false;
    let heldCodex: (() => void) | null = null;
    let heldOpenCode: (() => void) | null = null;
    let heldHermes: (() => void) | null = null;
    let heldWeb: (() => void) | null = null;
    const background: ChildProcessWithoutNullStreams[] = [];
    const written = new Map<string, string>();
    const files = { write: async (path: string, content: string | Buffer) => {
      written.set(path, Buffer.isBuffer(content) ? content.toString('utf8') : content);
      if (nativeAsset === codexAsset && path.includes('/.agents/skills/') && path.endsWith('/SKILL.md')) s3Stats.codexSkillStages++;
      if (nativeAsset === opencodeAsset && path.includes('/.opencode/skills/') && path.endsWith('/SKILL.md')) s3Stats.opencodeSkillStages++;
      if (nativeAsset === hermesAsset && path.includes('/hermes/skills/') && path.endsWith('/SKILL.md')) s3Stats.hermesSkillStages++;
      await sandbox.files.write(path, content);
    }, read: sandbox.files.read };
    const nativeWeb = async (runtime: 'codex' | 'opencode' | 'hermes', prompt: string,
      options: { onStdout?: (value: string) => void } | undefined) => {
      const relay = JSON.parse(written.get('/tmp/manus-web-mcp.json') ?? '{}') as { mcpServers?: { manus_web?: { url: string } } };
      if (!relay.mcpServers?.manus_web?.url) throw new Error('Owned MCP endpoint missing');
      const client = new Client({ name: `local-${runtime}-substitute`, version: '1' });
      try {
        await client.connect(new StreamableHTTPClientTransport(new URL(relay.mcpServers.manus_web.url)));
        if ((await client.listTools()).tools.map((tool) => tool.name).sort().join(',') !== 'fetch_content,search') throw new Error('Managed tools changed');
        const emit = (record: object) => options?.onStdout?.(JSON.stringify(record) + '\n');
        if (prompt.startsWith('S5B_WEB_ERROR')) {
          const invalid = await client.callTool({ name: 'fetch_content', arguments: { urls: ['https://example.org:444/'] } });
          if (!invalid.isError) throw new Error('Expected local invalid argument response');
          if (!JSON.stringify(invalid).includes('invalid_arguments')) throw new Error('Host policy callback was not observed');
          if (runtime === 'codex') {
            emit({ type: 'item.completed', item: { type: 'mcp_tool_call', server: 'manus_web', tool: 'fetch_content',
              status: 'failed', error: invalid } }); emit({ type: 'turn.completed' });
          } else if (runtime === 'opencode') {
            emit({ type: 'tool_use', part: { type: 'tool', tool: 'manus_web_fetch_content', callID: 'opencode-error-1',
              state: { status: 'error', output: JSON.stringify(invalid) } } });
            emit({ type: 'step_finish', part: { type: 'step-finish', reason: 'stop' } });
          } else {
            emit({ type: 'tool_result', name: 'mcp-manus_web-fetch_content', output: JSON.stringify(invalid), is_error: true });
            emit({ type: 'result', exit_code: 0, text: 'local fixture recovered' });
          }
          return;
        }
        if (prompt.startsWith('S5B_WEB_STALE') && runtime === 'codex') {
          await new Promise<void>((resolve) => { heldWeb = resolve; pending.add(resolve); });
          if (heldWeb) pending.delete(heldWeb);
          heldWeb = null;
          if (killed) return;
          const stale = await client.callTool({ name: 'search', arguments: { query: 'fixture source' } });
          if (!stale.isError || !JSON.stringify(stale).includes('unavailable'))
            throw new Error('Stale captured host capability was not refused');
          emit({ type: 'item.completed', item: { type: 'mcp_tool_call', server: 'manus_web', tool: 'search',
            status: 'failed', error: stale } });
          emit({ type: 'turn.completed' });
          return;
        }
        const search = await client.callTool({ name: 'search', arguments: { query: 'fixture source' } });
        const fetched = await client.callTool({ name: 'fetch_content', arguments: { urls: ['https://example.com/'] } });
        if (search.isError || fetched.isError) throw new Error('Local MCP call failed');
        await files.write('/artifacts/web-report.md', '# Local native fixture\n\nhttps://example.com/\n');
        if (prompt.startsWith('S5B_WEB_HOLD')) {
          await new Promise<void>((resolve) => { heldWeb = resolve; pending.add(resolve); });
          if (heldWeb) pending.delete(heldWeb);
          heldWeb = null;
          if (killed) return;
        }
        if (runtime === 'codex') {
          emit({ type: 'item.started', item: { type: 'mcp_tool_call', id: 'codex-search-1', server: 'manus_web', tool: 'search', arguments: { query: 'fixture source' } } });
          emit({ type: 'item.completed', item: { type: 'mcp_tool_call', id: 'codex-search-1', server: 'manus_web', tool: 'search', status: 'completed', result: search } });
          emit({ type: 'item.completed', item: { type: 'mcp_tool_call', id: 'codex-fetch-1', server: 'manus_web', tool: 'fetch_content', status: 'completed', result: fetched } });
          emit({ type: 'turn.completed' });
        } else if (runtime === 'opencode') {
          emit({ type: 'tool_use', part: { type: 'tool', tool: 'manus_web_search', callID: 'opencode-search-1', state: { status: 'completed', output: JSON.stringify(search) } } });
          emit({ type: 'tool_use', part: { type: 'tool', tool: 'manus_web_fetch_content', callID: 'opencode-fetch-1', state: { status: 'completed', output: JSON.stringify(fetched) } } });
          emit({ type: 'step_finish', part: { type: 'step-finish', reason: 'stop' } });
        } else {
          emit({ type: 'tool_use', name: 'mcp-manus_web-search', tool_call_id: 'hermes-search-1', input: { query: 'fixture source' } });
          emit({ type: 'tool_result', name: 'mcp-manus_web-search', tool_call_id: 'hermes-search-1', output: JSON.stringify(search) });
          emit({ type: 'tool_use', name: 'mcp-manus_web-fetch_content', tool_call_id: 'hermes-fetch-1', input: { urls: ['https://example.com/'] } });
          emit({ type: 'tool_result', name: 'mcp-manus_web-fetch_content', tool_call_id: 'hermes-fetch-1', output: JSON.stringify(fetched) });
          emit({ type: 'result', exit_code: 0, text: 'local fixture done' });
        }
      } finally { await client.close(); }
    };
    return { ...sandbox, sandboxId: `fixture-s3-${s3Stats.creates}`,
      getInfo: async () => ({ templateId: nativeAsset.expectedTemplateId }),
      files,
      commands: { startBackground: process.env.S5A_MCP_E2E === '1' ? async (_command, options) => {
        const path = `/tmp/manus-web-fixture-${randomUUID()}.cjs`;
        await writeFile(path, written.get('/tmp/manus-web-mcp-server.cjs') ?? '');
        const processHandle = spawn(process.execPath, [path], { env: { ...process.env, ...options.envs } });
        background.push(processHandle);
        processHandle.stdout.on('data', (chunk: Buffer) => options.onStdout(chunk.toString('utf8')));
        processHandle.stderr.on('data', (chunk: Buffer) => options.onStderr(chunk.toString('utf8')));
        return { pid: processHandle.pid!, sendStdin: async (data: string) => { processHandle.stdin.write(data); },
          wait: () => new Promise((resolve) => processHandle.once('exit', resolve)),
          kill: async () => processHandle.kill('SIGKILL'),
          disconnect: async () => { processHandle.stdout.removeAllListeners('data'); processHandle.stderr.removeAllListeners('data'); } };
      } : undefined,
      run: async (command, options) => {
        if (process.env.S5A_MCP_E2E === '1' && command === '/usr/local/bin/node --version')
          return { exitCode: 0, stdout: process.version, stderr: '' };
        if (command.includes('sha256sum /opt/e2b-agent/run-agent.py')) return { exitCode: 0, stderr: '',
          stdout: `${nativeAsset.launcherSha256}  /opt/e2b-agent/run-agent.py\n${nativeAsset.configuratorSha256}  /opt/e2b-agent/configure.py\n${nativeAsset === codexAsset ? `codex-cli ${nativeAsset.cliVersion}` : nativeAsset === opencodeAsset || nativeAsset === hermesAsset ? nativeAsset.cliVersion : `${nativeAsset.cliVersion} (Claude Code)`}\n` };
        if (nativeAsset === codexAsset && command.includes('/usr/bin/python3 -c ') && command.includes('shutil.which("codex")'))
          return { exitCode: 0, stderr: '', stdout: JSON.stringify({ path: command.includes('PATH=/workspace/bin:')
            ? '/workspace/bin/codex' : '/usr/local/bin/codex', sha256: 'c'.repeat(64) }) };
        if (nativeAsset === codexAsset && command.includes('S4B_SKILL_SCAN')) return { exitCode: 0, stderr: '', stdout: '{"activeRoot":null,"entryCount":0}' };
        if (nativeAsset === opencodeAsset && command.includes('shutil.which("opencode")'))
          return { exitCode: 0, stderr: '', stdout: JSON.stringify({ path: '/usr/local/bin/opencode', sha256: 'd'.repeat(64) }) };
        if (nativeAsset === hermesAsset && command.includes('shutil.which("hermes")'))
          return { exitCode: 0, stderr: '', stdout: JSON.stringify({ path: '/usr/local/bin/hermes', sha256: 'e'.repeat(64) }) };
        if (nativeAsset === hermesAsset && command.includes('markers=[]'))
          return { exitCode: 0, stderr: '', stdout: JSON.stringify({ count: 0, markers: [] }) };
        if (nativeAsset === hermesAsset && command.includes('chr(10).join'))
          return { exitCode: 0, stderr: '', stdout: '' };
        if (nativeAsset === opencodeAsset && command.includes('S4C_SKILL_SCAN'))
          return scanOpenCodeSkills(command, written);
        if (nativeAsset === opencodeAsset && command.includes('import base64,json,os,stat,sys'))
          return { exitCode: 0, stderr: '', stdout: '[]' };
        if (nativeAsset === opencodeAsset && command.includes("if test -e '/workspace/AGENTS.md'"))
          return { exitCode: written.has('/workspace/AGENTS.md') ? 0 : 2, stderr: '', stdout: '' };
        if (command.includes('if test -e') && command.includes('.codex/config.toml')) return { exitCode: 2, stdout: '', stderr: '' };
        if (command.startsWith('python3 /tmp/manus-harness-prepare.py')) {
          s3Stats.preparationRuns++;
          if (options?.envs?.FM_API_KEY) throw new Error('Preparation received FM key');
          const recipe = JSON.parse(await files.read('/tmp/manus-recipe.json')) as { steps: string[] };
          if (nativeAsset === hermesAsset && recipe.steps.some((step) => step.includes('S4D_PREP_FAIL'))) {
            await files.write('/tmp/manus-handoff.json', JSON.stringify({ exitCode: 17, step: 0,
              log: 'synthetic Hermes preparation failure', truncated: false, cwd: '/workspace', env: {} }));
            return { exitCode: 17, stdout: '', stderr: 'synthetic Hermes preparation failure' };
          }
          await files.write('/tmp/manus-handoff.json', JSON.stringify({ exitCode: 0, step: recipe.steps.length,
            log: 'fixture prepared', truncated: false, cwd: '/workspace', env: { TEST_VALUE: 'fixture',
              ...(recipe.steps.some((step) => step.includes('PATH=/workspace/bin:')) ? { PATH: '/workspace/bin:/usr/local/bin:/usr/bin' } : {}) } }));
          if (nativeAsset === codexAsset) {
            const home = '/home/user/.local/share/e2b-agent/codex';
            const model = options?.envs?.FM_MODEL ?? 'MiniMaxAI/MiniMax-M2.5';
            await files.write(`${home}/config.toml`, 'model = "fm-agent"\nmodel_provider = "cloudru_fm"\n[model_providers.cloudru_fm]\nname = "Cloud.ru FM via local gateway"\nbase_url = "http://127.0.0.1:4000/v1"\nenv_key = "FM_GATEWAY_KEY"\nwire_api = "responses"\nrequires_openai_auth = false\nsupports_websockets = false\n');
            await files.write(`${home}/gateway.yaml`, JSON.stringify({ model_list: [{ model_name: 'fm-agent', litellm_params: {
              model: `openai/${model}`, api_base: 'https://foundation-models.api.cloud.ru/v1', api_key: 'os.environ/FM_API_KEY', use_chat_completions_api: true,
            } }], general_settings: { master_key: 'os.environ/FM_GATEWAY_KEY' } }));
            await files.write(`${home}/profile.json`, JSON.stringify({ runtime: 'codex', model, base: 'https://foundation-models.api.cloud.ru/v1', context: '196608' }));
            await files.write(`${home}/runtime-env.json`, JSON.stringify({ CODEX_HOME: home }));
          }
          if (nativeAsset === opencodeAsset) {
            const home = '/home/user/.local/share/e2b-agent/opencode';
            const model = options?.envs?.FM_MODEL ?? 'MiniMaxAI/MiniMax-M2.5';
            await files.write(`${home}/opencode.json`, JSON.stringify({ $schema: 'https://opencode.ai/config.json', model: `cloudru_fm/${model}`,
              provider: { cloudru_fm: { npm: '@ai-sdk/openai-compatible', name: 'Cloud.ru FM',
                options: { baseURL: 'https://foundation-models.api.cloud.ru/v1', apiKey: '{env:FM_API_KEY}' },
                models: { [model]: { name: model, limit: { context: 196608, output: 32000 } } } } },
              shell: '/bin/bash', permission: { bash: 'allow', read: 'allow', edit: 'allow',
                external_directory: { '/workspace/**': 'allow', '/artifacts/**': 'allow' }, webfetch: 'deny', websearch: 'deny' } }));
            await files.write(`${home}/profile.json`, JSON.stringify({ runtime: 'opencode', model,
              base: 'https://foundation-models.api.cloud.ru/v1', context: '196608' }));
            await files.write(`${home}/runtime-env.json`, JSON.stringify({ OPENCODE_CONFIG: `${home}/opencode.json`,
              OPENCODE_DISABLE_EXTERNAL_SKILLS: '1', OPENCODE_DISABLE_DEFAULT_PLUGINS: '1', OPENCODE_DISABLE_MODELS_FETCH: '1' }));
          }
          if (nativeAsset === hermesAsset) {
            const home = '/home/user/.local/share/e2b-agent/hermes';
            const model = options?.envs?.FM_MODEL ?? 'MiniMaxAI/MiniMax-M2.5';
            await files.write(`${home}/config.yaml`, JSON.stringify({ providers: { cloudru_fm: {
              api: 'https://foundation-models.api.cloud.ru/v1', key_env: 'FM_API_KEY', transport: 'chat_completions',
              context_length: 196608, discover_models: false } }, model: { provider: 'custom:cloudru_fm', default: model },
              terminal: { backend: 'local' }, agent: { disabled_toolsets: ['web', 'search'] } }));
            await files.write(`${home}/profile.json`, JSON.stringify({ runtime: 'hermes', model,
              base: 'https://foundation-models.api.cloud.ru/v1', context: '196608' }));
            await files.write(`${home}/runtime-env.json`, JSON.stringify({ HERMES_HOME: home }));
          }
          return { exitCode: 0, stdout: '', stderr: '' };
        }
        if (command === '/tmp/run-codex.sh') {
          s3Stats.agentRuns++;
          s3Stats.codexAgentRuns++;
          if (!options?.envs?.FM_API_KEY || options.envs.FM_CONTEXT_LENGTH !== '196608') throw new Error('Codex credential phase mismatch');
          if (!(written.get('/tmp/run-codex.sh') ?? '').includes('exec -c approval_policy=never -c model_context_window=196608 -c allow_login_shell=false -c features.shell_snapshot=false -c features.shell_snapshot_v2=false'))
            throw new Error('Codex native context override missing');
          const prompt = await files.read('/tmp/prompt.txt');
          if (process.env.S5B_MCP_E2E === '1' && prompt.startsWith('S5B_WEB_')) {
            await nativeWeb('codex', prompt, options); return { exitCode: 0, stdout: '', stderr: '' };
          }
          if (prompt.includes('S4B_HOLD')) {
            await new Promise<void>((resolve) => { heldCodex = resolve; pending.add(resolve); });
            if (heldCodex) pending.delete(heldCodex);
            heldCodex = null;
            if (killed) return { exitCode: 137, stdout: '', stderr: 'interrupted' };
          }
          if (prompt.includes('S4B_FAIL')) {
            options.onStdout?.('{"type":"turn.failed","error":{"message":"synthetic CLI failure"}}\n');
            return { exitCode: 1, stdout: '', stderr: 'synthetic CLI failure' };
          }
          if (prompt === 'Use your shell command tool to run /bin/bash /tmp/manus-personal-runtime-probe.sh. Then reply briefly.') {
            const probe = written.get('/tmp/manus-personal-runtime-probe.sh')?.match(/^#!\/bin\/bash\nset -euo pipefail\nprintf '%s' '([a-f0-9]{48})' > \/artifacts\/runtime-check\.txt\n$/);
            if (!probe || written.has('/artifacts/runtime-check.txt')) throw new Error('Codex probe preseeded');
            await files.write('/artifacts/runtime-check.txt', probe[1]!);
          } else {
            const selected = [...written.entries()].find(([path, content]) =>
              path.includes('/.agents/skills/') && path.endsWith('/SKILL.md') && content.includes('S4B_CODEX_ONLY'));
            if (prompt.includes('S4B_SOURCE')) {
              if (!selected || !(written.get('/workspace/AGENTS.md') ?? '').includes('/workspace/.manus/harness/')) throw new Error('Selected Codex source missing');
              await files.write('/artifacts/codex-proof.txt', 's4b-codex-selected-source-ok');
            } else if (prompt.includes('S4B_NATIVE_SOURCE')) {
              if (![...written.entries()].some(([path, content]) => path.includes('/.agents/skills/') && path.endsWith('/SKILL.md')
                && content === '# Native fixture')) throw new Error('Selected Codex native source missing');
              await files.write('/artifacts/codex-native.txt', 's4b-codex-native-ok');
            } else if (prompt.includes('S4B_RECIPE')) await files.write('/artifacts/codex-recipe.txt', 's4b-codex-recipe-ok');
            else await files.write('/artifacts/codex-manual.txt', 's4b-codex-manual-ok');
          }
          options.onStdout?.('{"type":"item.completed","item":{"id":"reply","type":"agent_message","text":"done"}}\n{"type":"turn.completed"}\n');
          return { exitCode: 0, stdout: '', stderr: '' };
        }
        if (command === '/tmp/run-opencode.sh') {
          s3Stats.agentRuns++;
          s3Stats.opencodeAgentRuns++;
          if (!options?.envs?.FM_API_KEY || options.envs.FM_CONTEXT_LENGTH !== '196608') throw new Error('OpenCode credential phase mismatch');
          if (!(written.get('/tmp/run-opencode.sh') ?? '').includes('run --format json --model')) throw new Error('OpenCode native argv missing');
          const prompt = await files.read('/tmp/prompt.txt');
          if (process.env.S5B_MCP_E2E === '1' && prompt.startsWith('S5B_WEB_')) {
            await nativeWeb('opencode', prompt, options); return { exitCode: 0, stdout: '', stderr: '' };
          }
          if (prompt.includes('S4C_HOLD')) {
            await new Promise<void>((resolve) => { heldOpenCode = resolve; pending.add(resolve); });
            if (heldOpenCode) pending.delete(heldOpenCode);
            heldOpenCode = null;
            if (killed) return { exitCode: 137, stdout: '', stderr: 'interrupted' };
          }
          if (prompt === 'Use your bash shell tool to run /bin/bash /tmp/manus-personal-runtime-probe.sh. Then reply briefly.') {
            const probe = written.get('/tmp/manus-personal-runtime-probe.sh')?.match(/^#!\/bin\/bash\nset -euo pipefail\nprintf '%s' '([a-f0-9]{48})' > \/artifacts\/runtime-check\.txt\n$/);
            if (!probe || written.has('/artifacts/runtime-check.txt')) throw new Error('OpenCode probe preseeded');
            await files.write('/artifacts/runtime-check.txt', probe[1]!);
          } else if (prompt.includes('S4C_SOURCE')) {
            if (![...written.entries()].some(([path, content]) => path.startsWith('/workspace/.opencode/skills/') && path.endsWith('/SKILL.md') && content.includes('S4C_SELECTED')))
              throw new Error('OpenCode selected skill missing');
            await files.write('/artifacts/opencode-source.txt', 's4c-opencode-source-ok');
          } else if (prompt.includes('S4C_RECIPE')) await files.write('/artifacts/opencode-recipe.txt', 's4c-opencode-recipe-ok');
          else await files.write('/artifacts/opencode-manual.txt', 's4c-opencode-manual-ok');
          options.onStdout?.('{"type":"tool_use","part":{"type":"tool","tool":"bash","callID":"call-1","state":{"status":"completed","input":{"command":"fixture"},"output":"ok","metadata":{"exit":0}}}}\n{"type":"step_finish","part":{"type":"step-finish","reason":"tool-calls"}}\n{"type":"text","part":{"type":"text","text":"done"}}\n{"type":"step_finish","part":{"type":"step-finish","reason":"stop"}}\n');
          return { exitCode: 0, stdout: '', stderr: '' };
        }
        if (command === '/tmp/run-hermes.sh') {
          s3Stats.agentRuns++;
          s3Stats.hermesAgentRuns++;
          if (!options?.envs?.FM_API_KEY || options.envs.FM_CONTEXT_LENGTH !== '196608') throw new Error('Hermes credential phase mismatch');
          const runner = written.get('/tmp/run-hermes.sh') ?? '';
          if (!runner.includes('chat -q "$(cat /tmp/prompt.txt)" --oneshot --format stream-json --toolsets terminal,file,skills')
            || !runner.includes('HERMES_EPHEMERAL_SYSTEM_PROMPT=') || runner.includes('max_tokens')) throw new Error('Hermes native argv missing');
          const prompt = await files.read('/tmp/prompt.txt');
          if (process.env.S5B_MCP_E2E === '1' && prompt.startsWith('S5B_WEB_')) {
            await nativeWeb('hermes', prompt, options); return { exitCode: 0, stdout: '', stderr: '' };
          }
          if (prompt === 'Use your terminal tool to run /bin/bash /tmp/manus-personal-runtime-probe.sh. Then reply briefly.' && failNextHermesCheck) {
            failNextHermesCheck = false;
            options.onStdout?.('{"type":"result","exit_code":1,"error":"synthetic check failure"}\n');
            return { exitCode: 1, stdout: '', stderr: 'synthetic check failure' };
          }
          if (prompt.includes('S4D_HOLD')) {
            await new Promise<void>((resolve) => { heldHermes = resolve; pending.add(resolve); });
            if (heldHermes) pending.delete(heldHermes);
            heldHermes = null;
            if (killed) return { exitCode: 137, stdout: '', stderr: 'interrupted' };
          }
          if (prompt.includes('S4D_FAIL')) {
            options.onStdout?.('{"type":"result","exit_code":1,"error":"synthetic failure"}\n');
            return { exitCode: 1, stdout: '', stderr: 'synthetic failure' };
          }
          if (prompt === 'Use your terminal tool to run /bin/bash /tmp/manus-personal-runtime-probe.sh. Then reply briefly.') {
            const probe = written.get('/tmp/manus-personal-runtime-probe.sh')?.match(/^#!\/bin\/bash\nset -euo pipefail\nprintf '%s' '([a-f0-9]{48})' > \/artifacts\/runtime-check\.txt\n$/);
            if (!probe || written.has('/artifacts/runtime-check.txt')) throw new Error('Hermes probe preseeded');
            await files.write('/artifacts/runtime-check.txt', probe[1]!);
          } else if (prompt.includes('S4D_SOURCE')) {
            if (![...written.entries()].some(([path, content]) => path.includes('/hermes/skills/') && path.endsWith('/SKILL.md') && content.includes('S4D_SELECTED')))
              throw new Error('Hermes selected skill missing');
            await files.write('/artifacts/hermes-source.txt', 's4d-hermes-source-ok');
          } else if (prompt.includes('S4D_RECIPE')) await files.write('/artifacts/hermes-recipe.txt', 's4d-hermes-recipe-ok');
          else await files.write('/artifacts/hermes-manual.txt', 's4d-hermes-manual-ok');
          options.onStdout?.('{"type":"tool_use","name":"terminal","input":{"command":"fixture"}}\n{"type":"tool_result","name":"terminal","output":"{\\"output\\":\\"ok\\",\\"exit_code\\":0,\\"error\\":null}","is_error":false}\n{"type":"text","text":"done"}\n{"type":"result","exit_code":0,"text":"done"}\n');
          return { exitCode: 0, stdout: '', stderr: '' };
        }
        if (command === '/tmp/run-claude.sh') {
          s3Stats.agentRuns++;
          s3Stats.claudeAgentRuns++;
          if (!options?.envs?.FM_API_KEY || !options.envs.FM_MODEL || options.envs.FM_CONTEXT_LENGTH !== '196608'
            || Object.keys(options.envs).sort().join(',') !== 'FM_API_KEY,FM_CONTEXT_LENGTH,FM_MODEL') {
            throw new Error('Agent SDK credential phase mismatch');
          }
          const prompt = await files.read('/tmp/prompt.txt');
          if (process.env.S5A_MCP_E2E === '1' && prompt.startsWith('S5A_WEB_')) {
            const config = JSON.parse(written.get('/tmp/manus-web-mcp.json') ?? '{}') as { mcpServers?: { manus_web?: { url: string } } };
            if (!config.mcpServers?.manus_web?.url || !(written.get('/tmp/run-claude.sh') ?? '').includes('--strict-mcp-config'))
              throw new Error('Managed web config unavailable');
            const client = new Client({ name: 'fixture-native-substitute', version: '1' });
            try {
              await client.connect(new StreamableHTTPClientTransport(new URL(config.mcpServers.manus_web.url)));
              const tools = await client.listTools();
              if (tools.tools.map((tool) => tool.name).sort().join(',') !== 'fetch_content,search') throw new Error('Unexpected MCP tools');
              const fetchOnly = prompt.startsWith('S5A_WEB_FETCH_ONLY');
              const search = fetchOnly ? null : await client.callTool({ name: 'search', arguments: { query: 'fixture source' } });
              const fetched = await client.callTool({ name: 'fetch_content', arguments: { urls: ['https://example.com/'] } });
              if (search?.isError || fetched.isError || !JSON.stringify(fetched).includes('fixture page')) throw new Error('MCP fixture call failed');
              const report = '# Источник\n\nМатериал: https://example.com/\n';
              await files.write('/artifacts/web-report.md', report);
              if (search) {
                options?.onStdout?.(JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', id: 'search-1', name: 'mcp__manus_web__search', input: { query: 'fixture source' } }] } }) + '\n');
                options?.onStdout?.(JSON.stringify({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 'search-1', content: search.content }] } }) + '\n');
              }
              options?.onStdout?.(JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', id: 'fetch-1', name: 'mcp__manus_web__fetch_content', input: { urls: ['https://example.com/'] } }] } }) + '\n');
              options?.onStdout?.(JSON.stringify({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 'fetch-1', content: fetched.content }] } }) + '\n');
              if (prompt.startsWith('S5A_WEB_HOLD')) {
                await new Promise<void>((resolve) => { heldWeb = resolve; pending.add(resolve); });
                if (heldWeb) pending.delete(heldWeb);
                heldWeb = null;
                if (killed) return { exitCode: 137, stdout: '', stderr: 'interrupted' };
              }
              options?.onStdout?.(JSON.stringify({ type: 'result', subtype: 'success', is_error: false, result: report }) + '\n');
              return { exitCode: 0, stdout: '', stderr: '' };
            } finally { await client.close(); }
          }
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
      kill: async () => { killed = true; for (const processHandle of background) processHandle.kill('SIGKILL');
        if (heldWeb) { pending.delete(heldWeb); heldWeb(); heldWeb = null; }
        if (heldCodex) { pending.delete(heldCodex); heldCodex(); heldCodex = null; }
        if (heldOpenCode) { pending.delete(heldOpenCode); heldOpenCode(); heldOpenCode = null; }
        if (heldHermes) { pending.delete(heldHermes); heldHermes(); heldHermes = null; }
        s3Stats.kills++; await sandbox.kill(); } };
  }, async killById() { s3Stats.kills++; } };
  const s3 = process.env.S3_E2E === '1';
  const app = await createApp({ mode: 'live', sandboxFactory: s3Factory,
    ...(process.env.S5A_MCP_E2E === '1' ? { testWebTransport: (async (url: string | URL | Request) => {
      const value = String(url);
      if (value.startsWith('https://api.search.tinyfish.ai/')) return Response.json({ query: 'fixture source', total_results: 1, page: 1,
        results: [{ position: 1, site_name: 'Fixture', url: 'https://example.com/', title: 'Fixture', snippet: 'fixture source' }] });
      if (value === 'https://api.fetch.tinyfish.ai/') return Response.json({ results: [{ url: 'https://example.com/',
        final_url: 'https://example.com/', title: null, description: null, language: null,
        author: null, published_date: null, format: 'markdown', text: 'fixture page ' + 'x'.repeat(20_000) }], errors: [] });
      throw new Error('Unexpected provider endpoint');
    }) as typeof fetch } : {}),
    testPreparation: { config: { asset: s3Asset, maxMs: 900000, reason: null },
      codexConfig: { asset: codexAsset, maxMs: 900000, reason: null },
      opencodeConfig: { asset: opencodeAsset, maxMs: 900000, reason: null },
      hermesConfig: { asset: hermesAsset, maxMs: 900000, reason: null },
      assetControl: { getTags: async () => [{ tag: `build-${s3Asset.expectedBuildId}`, buildId: s3Asset.expectedBuildId }],
        getBuildStatus: async (id, buildId) => ({ templateID: id, buildID: buildId, status: 'ready' }) } },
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
  if (process.env.S5B_MCP_E2E === '1') {
    const controlDb = new PrismaClient();
    app.addHook('onClose', async () => controlDb.$disconnect());
    app.post('/__e2e/s5b-web-account', async (request) => {
      const value = request.body as { enabled?: unknown; searchCap?: unknown; fetchCap?: unknown };
      if (typeof value?.enabled !== 'boolean' || (value.searchCap !== undefined && (typeof value.searchCap !== 'number' || !Number.isInteger(value.searchCap) || value.searchCap < 0))
        || (value.fetchCap !== undefined && (typeof value.fetchCap !== 'number' || !Number.isInteger(value.fetchCap) || value.fetchCap < 0)))
        throw new Error('Invalid local web control');
      const account = await controlDb.webProviderAccountPolicy.update({ where: { id: process.env.WEB_PROVIDER_ACCOUNT_ID! },
        data: { enabled: value.enabled, ...(value.searchCap === undefined ? {} : { searchCap: Number(value.searchCap) }),
          ...(value.fetchCap === undefined ? {} : { fetchCap: Number(value.fetchCap) }) } });
      return { enabled: account.enabled, searchCap: account.searchCap, fetchCap: account.fetchCap,
        receipts: await controlDb.webRequestReceipt.count({ where: { accountId: account.id } }) };
    });
    app.post('/__e2e/s5b-hermes-qualification', async (request) => {
      const value = request.body as { qualified?: unknown };
      if (typeof value?.qualified !== 'boolean' || !hermesQualification) throw new Error('Invalid local Hermes control');
      if (value.qualified) Object.assign(hermesAsset, { webMcpClientQualification: hermesQualification });
      else Reflect.deleteProperty(hermesAsset, 'webMcpClientQualification');
      return { qualified: Boolean(hermesAsset.webMcpClientQualification) };
    });
  }
  app.post('/__e2e/fail-next-hermes-check', async () => { failNextHermesCheck = true; return { armed: true }; });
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
