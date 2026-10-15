import { Template } from 'e2b';
import type { RuntimeAsset } from '@manusru/shared';
import { withinDeadline, type E2BSandbox } from '@manusru/sandbox';

export interface AssetControl { getTags(templateId: string): Promise<Array<{ tag: string; buildId: string }>>; getBuildStatus(templateId: string, buildId: string): Promise<{ templateID: string; buildID: string; status: string }> }
export function e2bAssetControl(opts: { apiKey: string; apiUrl: string }): AssetControl {
  return {
    getTags: (id) => Template.getTags(id, opts),
    getBuildStatus: (id, buildId) => Template.getBuildStatus({ templateId: id, buildId }, opts),
  };
}
export async function observeAssetControl(asset: RuntimeAsset, control: AssetControl, deadlineAt?: number) {
  const tag = asset.selector.slice(asset.expectedTemplateId.length + 1);
  if (!asset.selector.startsWith(asset.expectedTemplateId + ':') || tag !== `build-${asset.expectedBuildId}`) throw new Error('Runtime asset selector mismatch');
  const check = () => Promise.all([
    control.getTags(asset.expectedTemplateId), control.getBuildStatus(asset.expectedTemplateId, asset.expectedBuildId),
  ]);
  const [tags, status] = deadlineAt ? await withinDeadline(check, deadlineAt) : await check();
  if (tags.find((item) => item.tag === tag)?.buildId !== asset.expectedBuildId || status.templateID !== asset.expectedTemplateId || status.buildID !== asset.expectedBuildId || status.status !== 'ready') throw new Error('Runtime asset changed');
}
export async function observeGuest(asset: RuntimeAsset, sandbox: E2BSandbox, control: AssetControl, deadlineAt?: number, runtimeId: 'claude' | 'codex' | 'opencode' | 'hermes' = 'claude') {
  if (!sandbox.getInfo) throw new Error('Sandbox identity unavailable');
  const info = deadlineAt ? await withinDeadline(() => sandbox.getInfo!(), deadlineAt) : await sandbox.getInfo();
  if (info.templateId !== asset.expectedTemplateId) throw new Error('Sandbox template mismatch');
  await observeAssetControl(asset, control, deadlineAt);
  const native = runtimeId === 'codex' ? 'codex' : runtimeId === 'opencode' ? 'opencode' : runtimeId === 'hermes' ? 'hermes' : 'claude-code';
  const cli = runtimeId === 'codex' ? 'codex' : runtimeId === 'opencode' ? 'opencode' : runtimeId === 'hermes' ? 'hermes' : 'claude';
  const probeWork = () => sandbox.commands.run(`test "$(cat /opt/e2b-agent/runtime)" = ${native} && test "\${E2B_AGENT_RUNTIME:-${native}}" = ${native} && test -f /opt/e2b-agent/run-agent.py && test ! -L /opt/e2b-agent/run-agent.py && test -f /opt/e2b-agent/configure.py && test ! -L /opt/e2b-agent/configure.py && test "$(stat -c %s /opt/e2b-agent/run-agent.py)" -le 262144 && test "$(stat -c %s /opt/e2b-agent/configure.py)" -le 262144 && sha256sum /opt/e2b-agent/run-agent.py /opt/e2b-agent/configure.py && ${cli} --version`, { timeoutMs: deadlineAt ? Math.min(10000, Math.max(1, deadlineAt - Date.now())) : 10000 });
  const probe = deadlineAt ? await withinDeadline(probeWork, deadlineAt) : await probeWork();
  if (probe.exitCode !== 0 || probe.stdout.length > 4096) throw new Error('Runtime asset probe failed');
  const lines = probe.stdout.trim().split('\n');
  const version = lines[2]?.trim().split(/\s+/) ?? [];
  const versionMatches = runtimeId === 'hermes' ? lines[2]?.trim() === asset.cliVersion : runtimeId === 'codex' ? (version.length === 2 && version[0] === 'codex-cli' && version[1] === asset.cliVersion)
    || (version.length === 1 && version[0] === asset.cliVersion) : version[0] === asset.cliVersion;
  if (!lines[0]?.startsWith(asset.launcherSha256 + '  /opt/e2b-agent/run-agent.py') || !lines[1]?.startsWith(asset.configuratorSha256 + '  /opt/e2b-agent/configure.py') || !versionMatches) throw new Error('Runtime asset files changed');
}
