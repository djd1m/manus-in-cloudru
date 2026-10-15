import type { SandboxEvent } from '@manusru/shared';

export interface OpenCodeStreamState { started: Set<string>; completed: Set<string>; terminal: 'completed' | 'failed' | null }
export function newOpenCodeStreamState(): OpenCodeStreamState { return { started: new Set(), completed: new Set(), terminal: null }; }
const bounded = (value: unknown) => typeof value === 'string' ? value.slice(0, 10_000) : JSON.stringify(value ?? null).slice(0, 10_000);
const field = (value: unknown) => value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const id = (value: unknown) => typeof value === 'string' ? value.slice(0, 256) : null;

/** One pinned OpenCode `run --format json` NDJSON envelope. */
export function parseOpenCodeStreamJson(rawLine: string, state: OpenCodeStreamState): SandboxEvent[] {
  const emit = (type: SandboxEvent['type'], data: Record<string, unknown>): SandboxEvent => ({ type, data, timestamp: Date.now() });
  if (Buffer.byteLength(rawLine) > 262_144) {
    state.terminal = 'failed';
    return [emit('error', { message: 'OpenCode native record exceeded limit', code: 'AGENT_EVENT_LIMIT' })];
  }
  let record: Record<string, unknown>;
  try { record = field(JSON.parse(rawLine)); } catch {
    state.terminal = 'failed';
    return [emit('error', { message: 'Invalid OpenCode native record', code: 'AGENT_EVENT_INVALID' })];
  }
  const part = field(record.part);
  const statePart = field(part.state);
  const meta = field(statePart.metadata);
  const native = { partId: id(part.id), messageId: id(part.messageID), sessionId: id(part.sessionID ?? record.sessionID) };
  if (state.started.size > 1000 || state.completed.size > 1000) {
    state.terminal = 'failed';
    return [emit('error', { message: 'OpenCode call limit exceeded', code: 'AGENT_EVENT_LIMIT' })];
  }
  if (record.type === 'error') {
    state.terminal = 'failed';
    const error = field(record.error);
    const data = field(error.data);
    const message = [data.message, error.message, error.name, record.message].find((value) => typeof value === 'string' && value.length > 0);
    const nativeErrorName = typeof error.name === 'string' && error.name.length > 0 ? error.name.slice(0, 256) : undefined;
    const statusCode = Number.isInteger(data.statusCode) && (data.statusCode as number) >= 100 && (data.statusCode as number) <= 599
      ? data.statusCode : undefined;
    const isRetryable = typeof data.isRetryable === 'boolean' ? data.isRetryable : undefined;
    return [emit('error', { message: bounded(message ?? 'OpenCode error'), code: 'AGENT_ERROR',
      ...(nativeErrorName ? { nativeErrorName } : {}), ...(statusCode === undefined ? {} : { statusCode }),
      ...(isRetryable === undefined ? {} : { isRetryable }), ...native })];
  }
  if (record.type === 'tool_use' && part.type === 'tool' && typeof part.tool === 'string') {
    const callId = id(part.callID);
    if (!callId) return [];
    const output: SandboxEvent[] = [];
    if (!state.started.has(callId)) {
      state.started.add(callId);
      output.push(emit('tool_call', { id: callId, tool: bounded(part.tool), input: bounded(statePart.input), ...native }));
    }
    if ((statePart.status === 'completed' || statePart.status === 'error') && !state.completed.has(callId)) {
      state.completed.add(callId);
      const exitCode = typeof meta.exit === 'number' && Number.isInteger(meta.exit) ? meta.exit : null;
      const toolOutput = statePart.status === 'error' && statePart.output == null && typeof statePart.error === 'string'
        ? statePart.error : statePart.output;
      output.push(emit('tool_result', { toolUseId: callId, output: bounded(toolOutput),
        status: statePart.status, exitCode, toolError: statePart.status === 'error' || exitCode !== null && exitCode !== 0, ...native }));
    }
    return output;
  }
  if (record.type === 'text' && part.type === 'text' && typeof part.text === 'string')
    return [emit('agent_message', { text: bounded(part.text), ...native })];
  if (record.type === 'step_finish' && part.type === 'step-finish') {
    if (part.reason === 'tool-calls') return [];
    if (part.reason === 'stop' && state.terminal !== 'failed') {
      state.terminal = 'completed';
      return [emit('task_complete', { reason: 'stop', ...native })];
    }
    state.terminal = 'failed';
    return [emit('error', { message: 'OpenCode terminal reason unavailable', code: 'AGENT_ERROR', reason: bounded(part.reason), ...native })];
  }
  return [];
}
