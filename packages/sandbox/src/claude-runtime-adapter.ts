import { modelContextLength } from '@manusru/shared';
import type { FmRuntimeCredential } from './sandbox-manager.js';

export function claudeCommandEnv(fm: FmRuntimeCredential): Record<string, string> {
  const contextLength = modelContextLength(fm.model);
  if (contextLength === null) throw new Error('Model context metadata unavailable');
  return { FM_API_KEY: fm.apiKey, FM_MODEL: fm.model, FM_CONTEXT_LENGTH: String(contextLength) };
}

export function claudeArgv(handoff?: { cwd?: string; env?: Record<string, string> }, web = false): string {
  const quote = (value: string) => "'" + value.replaceAll("'", "'\\''") + "'";
  const env = handoff?.env ?? {};
  const command = handoff
    ? `exec /usr/bin/env -- ${Object.entries(env).map(([key, value]) => quote(`${key}=${value}`)).join(' ')} /usr/bin/python3 /opt/e2b-agent/run-agent.py`
    : 'exec run-agent';
  return ['#!/bin/bash', 'set -euo pipefail', handoff?.cwd ? `cd ${quote(handoff.cwd)}` : 'cd /workspace',
    ...(!Object.hasOwn(env, 'TERM') ? ['export TERM=dumb'] : []),
    ...(!Object.hasOwn(env, 'CI') ? ['export CI=1'] : []),
    `${command} -p "$(cat /tmp/prompt.txt)" --output-format stream-json --verbose --dangerously-skip-permissions --disallowedTools WebSearch WebFetch${web ? ' --mcp-config /tmp/manus-web-mcp.json --strict-mcp-config' : ''}`,
  ].join('\n');
}
