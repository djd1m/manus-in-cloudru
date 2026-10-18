import type { SandboxEvent } from '@manusru/shared';

export interface CodexStreamState { started: Set<string>; completed: Set<string>; terminal: 'completed' | 'failed' | null }
export function newCodexStreamState(): CodexStreamState { return { started: new Set(), completed: new Set(), terminal: null }; }
const bounded = (value: unknown) => String(value ?? '').slice(0, 10_000);
const output = (value: unknown) => (typeof value === 'string' ? value : JSON.stringify(value ?? null)).slice(0, 10_000);

/** One native Codex `exec --json` NDJSON record. State is scoped to one CLI process. */
export function parseCodexStreamJson(rawLine: string, state: CodexStreamState): SandboxEvent[] {
  if (Buffer.byteLength(rawLine) > 262_144) {
    state.terminal = 'failed';
    return [{ type: 'error', data: { message: 'Codex native record exceeded limit', code: 'AGENT_EVENT_LIMIT' }, timestamp: Date.now() }];
  }
  let record: Record<string, unknown>;
  try { record = JSON.parse(rawLine) as Record<string, unknown>; } catch { return []; }
  if (!record || typeof record !== 'object' || Array.isArray(record)) return [];
  const at = Date.now();
  const emit = (type: SandboxEvent['type'], data: Record<string, unknown>): SandboxEvent => ({ type, data, timestamp: at });
  const item = record.item && typeof record.item === 'object' && !Array.isArray(record.item)
    ? record.item as Record<string, unknown> : null;
  const id = typeof item?.id === 'string' ? item.id.slice(0, 256) : null;
  if (state.started.size > 1000 || state.completed.size > 1000) {
    state.terminal = 'failed';
    return [emit('error', { message: 'Codex item limit exceeded', code: 'AGENT_EVENT_LIMIT' })];
  }
  if (record.type === 'item.started' && item?.type === 'command_execution' && id && !state.started.has(id)) {
    state.started.add(id);
    return [emit('tool_call', { id, tool: 'command_execution', input: bounded(item.command) })];
  }
  if (record.type === 'item.completed' && item?.type === 'command_execution' && id && !state.completed.has(id)) {
    state.completed.add(id);
    return [emit('tool_result', { toolUseId: id, output: bounded(item.aggregated_output),
      exitCode: typeof item.exit_code === 'number' ? item.exit_code : null, status: bounded(item.status) })];
  }
  if ((record.type === 'item.started' || record.type === 'item.completed') && item?.type === 'mcp_tool_call'
    && item.server === 'manus_web' && ['search', 'fetch_content'].includes(String(item.tool))) {
    const tool = `mcp__manus_web__${item.tool}`;
    if (record.type === 'item.started') {
      if (id && state.started.has(id)) return [];
      if (id) state.started.add(id);
      return [emit('tool_call', { id, tool, input: output(item.arguments), unpaired: id === null })];
    }
    if (id && state.completed.has(id)) return [];
    if (id) state.completed.add(id);
    return [emit('tool_result', { toolUseId: id, tool, output: output(item.result ?? item.error),
      toolError: Boolean(item.error) || item.status === 'failed', unpaired: id === null })];
  }
  if (record.type === 'item.completed' && item?.type === 'agent_message' && typeof item.text === 'string')
    return [emit('agent_message', { text: bounded(item.text), id })];
  if ((record.type === 'item.completed' || record.type === 'item.started') && item?.type === 'error')
    return [emit('console_output', { text: bounded(item.message), stream: 'stderr', id })];
  if (record.type === 'turn.completed') {
    state.terminal = 'completed';
    return [emit('task_complete', { result: bounded(record.usage ? '' : record.result) })];
  }
  if (record.type === 'turn.failed') {
    state.terminal = 'failed';
    return [emit('error', { message: bounded((record.error as Record<string, unknown> | undefined)?.message ?? 'Codex turn failed'), code: 'AGENT_ERROR' })];
  }
  if (record.type === 'error')
    return [emit('console_output', { text: bounded((record.error as Record<string, unknown> | undefined)?.message ?? record.message), stream: 'stderr' })];
  return [];
}
