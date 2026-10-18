import type { Logger } from 'pino';
import type { SandboxConfig, TaskInput, SandboxEvent, Artifact } from '@manusru/shared';
import { parseClaudeStreamJson } from './claude-event-parser.js';
import { generateClaudeMd } from './claude-md-generator.js';
import { ArtifactCollector } from './artifact-collector.js';
import { SandboxError } from './sandbox-error.js';
import { createHash } from 'node:crypto';
import { stageHarnessSource } from './harness-source-staging.js';
import { inspectOpenCodeInstructions } from './opencode-instructions.js';
import { initializeClaudeProfile, runPreparation } from './harness-preparation.js';
import { isDefinitiveCreateRejection } from './create-outcome.js';
import { withinDeadline } from './deadline.js';
import { ensureWorkspacePaths } from './workspace-preflight.js';
import { CLAUDE_ADAPTER_VERSION, CLAUDE_PARSER_VERSION, executionPlanOf, MODEL_METADATA_VERSION } from '@manusru/shared';
import { claudeArgv, claudeCommandEnv } from './claude-runtime-adapter.js';
import { codexArgv, CODEX_ADAPTER_VERSION, CODEX_PARSER_VERSION, stageCodexSelectedSkill, observeCodexExecutable } from './codex-runtime-adapter.js';
import { newCodexStreamState, parseCodexStreamJson } from './codex-event-parser.js';
import { guardCodexProfile } from './codex-profile-guard.js';
import { opencodeArgv, OPENCODE_ADAPTER_VERSION, OPENCODE_PARSER_VERSION, stageOpenCodeSelectedSkill, observeOpenCodeExecutable } from './opencode-runtime-adapter.js';
import { newOpenCodeStreamState, parseOpenCodeStreamJson } from './opencode-event-parser.js';
import { guardOpenCodeProfile } from './opencode-profile-guard.js';
import { hermesArgv, observeHermesExecutable, stageHermesSelectedSkill } from './hermes-runtime-adapter.js';
import { newHermesStreamState, parseHermesStreamJson } from './hermes-event-parser.js';
import { guardHermesProfile, verifyHermesPathRestore } from './hermes-profile-guard.js';
import { HERMES_ADAPTER_VERSION, HERMES_PARSER_VERSION } from '@manusru/shared';
import { OPENCODE_OUTPUT_TOKEN_BUDGET } from '@manusru/shared';
import { executionMaterialOf } from '@manusru/shared';
import { startTaskMcpRelay, webMcpAssetDigest, webMcpConfigDigest, type WebRelayHost } from './mcp-relay.js';
import { applyManagedWebProfile } from './managed-web-profile.js';

async function boundedKill(sandbox: E2BSandbox) {
  await withinDeadline(() => sandbox.kill(), Date.now() + 10000);
}

type FailurePhase = 'asset-control' | 'lifecycle-pending' | 'sandbox-create' | 'lifecycle-known'
  | 'guest-asset-observation' | 'executable-before' | 'workspace-preflight' | 'source-staging'
  | 'profile/preparation' | 'executable-after' | 'managed-probe-write' | 'native-skill-staging'
  | 'instructions/prompt-write' | 'profile-guard' | 'mcp-relay' | 'runner-write' | 'runner-chmod'
  | 'native-dispatch/wait' | 'artifact-collect' | 'artifact-persist';

const failureReasons: Readonly<Record<string, string>> = {
  'Runtime asset changed': 'asset-identity-changed',
  'Runtime asset files changed': 'asset-files-changed',
  'Create timeout': 'create-timeout',
  'Codex profile identity changed': 'profile-identity-changed',
  'Workspace path is unsafe': 'unsafe-workspace',
  'Invalid handoff cwd': 'invalid-handoff',
  'Incomplete preparation handoff': 'invalid-handoff',
  'Preparation status mismatch': 'invalid-handoff',
  'Codex executable observation invalid': 'executable-observation-invalid',
  'Trusted Codex executable unavailable': 'executable-unavailable',
  'Unmanaged Codex skill root exists': 'unmanaged-skill-root',
  'Selected Codex skill target collides with recipe skill': 'skill-target-collision',
  'Codex skill asset budget exceeded': 'skill-budget-exceeded',
  'Unsafe project Codex layer': 'unsafe-project-config',
  'Unsafe managed Codex file': 'unsafe-managed-config',
};

function safeField(value: unknown, field: string): unknown {
  try { return value !== null && (typeof value === 'object' || typeof value === 'function') ? (value as Record<string, unknown>)[field] : undefined; }
  catch { return undefined; }
}

function asSandboxError(value: unknown): SandboxError | null {
  try { return value instanceof SandboxError ? value : null; }
  catch { return null; }
}

function failureDiagnostic(error: unknown) {
  try {
    const name = safeField(error, 'name');
    const exceptionClass = name === 'TypeError' ? 'type-error' : name === 'SyntaxError' ? 'syntax-error'
      : name === 'TimeoutError' ? 'timeout' : name === 'TransportError' ? 'transport'
        : error instanceof SandboxError ? 'sandbox-error' : error instanceof Error ? 'error' : 'non-error';
    const message = safeField(error, 'message');
    const reason = typeof message === 'string' && Object.hasOwn(failureReasons, message) ? failureReasons[message] : 'other';
    const cause = safeField(error, 'cause');
    const code = safeField(cause, 'code') ?? safeField(error, 'code');
    const causeCode = code === 'ECONNRESET' ? 'connection-reset' : code === 'ETIMEDOUT' ? 'timed-out'
      : code === 'ECONNREFUSED' ? 'connection-refused' : code === 'ENOTFOUND' ? 'dns-not-found' : 'unknown';
    return { exceptionClass, reason, causeCode };
  } catch { return { exceptionClass: 'unknown', reason: 'other', causeCode: 'unknown' }; }
}

export interface E2BSandbox {
  sandboxId?: string;
  getInfo?(): Promise<{ templateId: string }>;
  files: { write(path: string, content: string | Buffer): Promise<void>; read(path: string): Promise<string> };
  commands: {
    startBackground?(cmd: string, opts: { onStdout(data: string): void; onStderr(data: string): void; timeoutMs: number; envs?: Record<string, string> }): Promise<SandboxBackgroundHandle>;
    run(cmd: string, opts?: {
      onStdout?: (data: string) => void;
      onStderr?: (data: string) => void;
      timeoutMs?: number;
      envs?: Record<string, string>;
    }): Promise<{ stdout: string; stderr: string; exitCode: number }>;
  };
  kill(): Promise<void>;
}
export interface SandboxBackgroundHandle { pid: number; sendStdin(data: string): Promise<void>; wait(): Promise<unknown>; kill(): Promise<boolean>; disconnect(): Promise<void> }

export interface E2BSandboxFactory {
  create(templateId: string, opts: { envs: Record<string, string>; timeoutMs: number; networkProfile?: 'npm-bootstrap-v1' }): Promise<E2BSandbox>;
  killById?(sandboxId: string): Promise<void>;
}

export interface FmRuntimeCredential { apiKey: string; model: string }

export class SandboxManager {
  private readonly active = new Map<string, E2BSandbox>();
  private readonly cancelled = new Set<string>();
  private readonly interruptKills = new Map<string, Promise<void>>();
  private readonly relays = new Map<string, { stop(): Promise<void> }>();
  private readonly collector: ArtifactCollector;

  constructor(
    private readonly config: SandboxConfig,
    private readonly sandboxFactory: E2BSandboxFactory,
    private readonly logger: Logger,
    private readonly assetObserver?: { pre(asset: import('@manusru/shared').RuntimeAsset, deadlineAt: number): Promise<void>; guest(asset: import('@manusru/shared').RuntimeAsset, sandbox: E2BSandbox, deadlineAt: number): Promise<void> },
  ) {
    this.collector = new ArtifactCollector(logger);
  }

  async killById(sandboxId: string): Promise<void> {
    if (!this.sandboxFactory.killById) throw new Error('Cleanup by ID unavailable');
    await withinDeadline(() => this.sandboxFactory.killById!(sandboxId), Date.now() + 10000);
  }

  async interrupt(taskId: string): Promise<void> {
    this.cancelled.add(taskId);
    await this.relays.get(taskId)?.stop();
    const sandbox = this.active.get(taskId);
    if (sandbox) {
      const kill = boundedKill(sandbox);
      this.interruptKills.set(taskId, kill);
      await kill;
    }
  }

  async *createAndExecute(
    task: TaskInput & { webHost?: WebRelayHost },
    fm: FmRuntimeCredential,
    persistArtifacts: (artifacts: Artifact[]) => Promise<void> = async () => {},
    lifecycle?: { pending(): Promise<void>; notCreated?(): Promise<void>; known(id: string): Promise<void>; unknown(): Promise<void>; cleanup(state: 'confirmed' | 'failed'): Promise<void>; preparation?(state: 'running' | 'succeeded' | 'failed'): Promise<void> },
  ): AsyncGenerator<SandboxEvent> {
    if (!fm?.apiKey || !fm.model) throw new SandboxError('FM credentials are missing', 'SANDBOX_CREATE_FAILED', task.taskId);
    const fmEnv = claudeCommandEnv(fm);
    const codex = task.executionSnapshot?.schemaVersion === 5;
    const opencode = task.executionSnapshot?.schemaVersion === 6;
    const hermes = task.executionSnapshot?.schemaVersion === 7;
    const native = codex || opencode || hermes;
    const snapshot = task.executionSnapshot;
    const web = snapshot && 'web' in snapshot ? snapshot.web : undefined;
    if (web && (!task.webHost || web.bundleDigest !== webMcpAssetDigest() || web.configDigest !== webMcpConfigDigest(snapshot?.runtimeId) ||
      !snapshot || !('purpose' in snapshot) || snapshot.purpose !== 'user' || (snapshot.runtimeId === 'claude' ? web.runtimeId !== undefined : web.runtimeId !== snapshot.runtimeId)
      || (snapshot.runtimeId === 'hermes' && !snapshot.asset.webMcpClientQualification)))
      throw new SandboxError('Web capability binding unavailable', 'SANDBOX_CREATE_FAILED', task.taskId);
    if (task.executionSnapshot?.schemaVersion === 4 && (
      task.executionSnapshot.modelId !== fm.model ||
      task.executionSnapshot.contextLength !== Number(fmEnv.FM_CONTEXT_LENGTH) ||
      task.executionSnapshot.modelMetadataVersion !== MODEL_METADATA_VERSION ||
      task.executionSnapshot.adapterVersion !== CLAUDE_ADAPTER_VERSION ||
      task.executionSnapshot.parserVersion !== CLAUDE_PARSER_VERSION ||
      (task.executionSnapshot.purpose === 'user' && !task.executionSnapshot.executionPlan) ||
      (task.executionSnapshot.purpose === 'runtime_validation' && (!task.executionSnapshot.nonce || task.executionSnapshot.executionPlan))
    )) throw new SandboxError('Runtime authorization snapshot changed', 'SANDBOX_CREATE_FAILED', task.taskId);
    if (codex && (task.executionSnapshot!.schemaVersion !== 5 ||
      task.executionSnapshot!.modelId !== fm.model || task.executionSnapshot!.contextLength !== Number(fmEnv.FM_CONTEXT_LENGTH) ||
      task.executionSnapshot!.modelMetadataVersion !== MODEL_METADATA_VERSION ||
      task.executionSnapshot!.adapterVersion !== CODEX_ADAPTER_VERSION || task.executionSnapshot!.parserVersion !== CODEX_PARSER_VERSION ||
      (task.executionSnapshot!.purpose === 'user' && !task.executionSnapshot!.material) ||
      (task.executionSnapshot!.purpose === 'runtime_validation' && (!task.executionSnapshot!.nonce || task.executionSnapshot!.material))))
      throw new SandboxError('Codex authorization snapshot changed', 'SANDBOX_CREATE_FAILED', task.taskId);
    if (opencode && (task.executionSnapshot!.schemaVersion !== 6 ||
      task.executionSnapshot!.modelId !== fm.model || task.executionSnapshot!.contextLength !== Number(fmEnv.FM_CONTEXT_LENGTH) ||
      task.executionSnapshot!.modelMetadataVersion !== MODEL_METADATA_VERSION ||
      task.executionSnapshot!.adapterVersion !== OPENCODE_ADAPTER_VERSION || task.executionSnapshot!.parserVersion !== OPENCODE_PARSER_VERSION ||
      task.executionSnapshot!.outputTokenBudget !== OPENCODE_OUTPUT_TOKEN_BUDGET ||
      (task.executionSnapshot!.purpose === 'user' && !task.executionSnapshot!.material) ||
      (task.executionSnapshot!.purpose === 'runtime_validation' && (!task.executionSnapshot!.nonce || task.executionSnapshot!.material))))
      throw new SandboxError('OpenCode authorization snapshot changed', 'SANDBOX_CREATE_FAILED', task.taskId);
    if (hermes && task.executionSnapshot?.schemaVersion === 7 && (task.executionSnapshot.modelId !== fm.model || task.executionSnapshot.contextLength !== Number(fmEnv.FM_CONTEXT_LENGTH) ||
      task.executionSnapshot!.modelMetadataVersion !== MODEL_METADATA_VERSION ||
      task.executionSnapshot!.adapterVersion !== HERMES_ADAPTER_VERSION || task.executionSnapshot!.parserVersion !== HERMES_PARSER_VERSION))
      throw new SandboxError('Hermes authorization snapshot changed', 'SANDBOX_CREATE_FAILED', task.taskId);
    let sandbox: E2BSandbox | undefined;
    let relay: { configPath: string; endpoint: string; stop(): Promise<void>; failed(): boolean } | undefined;
    let knownId: string | undefined;
    let identityPersisted = false;
    const recordKnown = async (created: E2BSandbox) => {
      knownId = created.sandboxId;
      if (!knownId) return false;
      await lifecycle?.known(knownId);
      identityPersisted = true;
      return true;
    };
    const deadlineAt = task.deadlineAt ?? Date.now() + this.config.taskTimeoutMs;
    const remaining = () => { const ms = deadlineAt - Date.now(); if (ms <= 0) throw new SandboxError('Task deadline elapsed', 'SANDBOX_TIMEOUT', task.taskId); return ms; };
    const beforeDispatch = () => {
      if (this.cancelled.has(task.taskId)) throw new SandboxError('Task interrupted', 'STREAM_ERROR', task.taskId);
      if (relay?.failed()) throw new SandboxError('Managed web relay disconnected', 'WEB_CAPABILITY_FAILED', task.taskId);
    };
    const plan = executionPlanOf(task.executionSnapshot);
    const material = executionMaterialOf(task.executionSnapshot);
    const probe = (task.executionSnapshot?.schemaVersion === 4 || task.executionSnapshot?.schemaVersion === 5 || task.executionSnapshot?.schemaVersion === 6 || task.executionSnapshot?.schemaVersion === 7) && task.executionSnapshot.purpose === 'runtime_validation' ? task.executionSnapshot : null;
    if (probe && !/^[a-f0-9]{48}$/.test(probe.nonce ?? ''))
      throw new SandboxError('Invalid runtime check nonce', 'SANDBOX_CREATE_FAILED', task.taskId);
    const recipeSnapshot = plan?.schemaVersion === 3 ? plan : null;
    const observedAsset = recipeSnapshot?.asset ?? ((task.executionSnapshot?.schemaVersion === 4 || task.executionSnapshot?.schemaVersion === 5 || task.executionSnapshot?.schemaVersion === 6 || task.executionSnapshot?.schemaVersion === 7) ? task.executionSnapshot.asset : null);
    const prepared = Boolean(material?.recipe);
    let preparationStarted = false;
    let preparationSucceeded = false;
    let phase: FailurePhase = 'asset-control';
    let translatedDiagnostic: ReturnType<typeof failureDiagnostic> | undefined;
    const eventQueue: SandboxEvent[] = [];
    let resolveReady: (() => void) | undefined;
    let stdoutPending = '';
    let stderrPending = '';
    let nativeStreamOverflow = false;
    let resultText: string | undefined;
    let agentError = false;
    let lastAgentText = '';
    const codexState = newCodexStreamState();
    const opencodeState = newOpenCodeStreamState();
    const hermesState = newHermesStreamState();

    const signal = () => { resolveReady?.(); resolveReady = undefined; };
    const redact = (value: string) => value.replaceAll(fm.apiKey, '[REDACTED]');
    const redactValue = (value: unknown): unknown => {
      if (typeof value === 'string') return redact(value);
      if (Array.isArray(value)) return value.map(redactValue);
      if (value && typeof value === 'object') {
        return Object.fromEntries(Object.entries(value).map(([key, item]) => [redact(key), redactValue(item)]));
      }
      return value;
    };
    const consumeLine = (raw: string, stream: 'stdout' | 'stderr') => {
      const line = redact(raw.replace(/\r$/, ''));
      if (!line) return;
      if (stream === 'stderr') {
        eventQueue.push({ type: 'console_output', data: { text: line, stream }, timestamp: Date.now() });
      } else {
        for (const event of codex ? parseCodexStreamJson(line, codexState) : opencode ? parseOpenCodeStreamJson(line, opencodeState) : hermes ? parseHermesStreamJson(line, hermesState) : parseClaudeStreamJson(line)) {
          event.data = redactValue(event.data) as Record<string, unknown>;
          if (event.type === 'agent_message') lastAgentText = String(event.data['text'] ?? lastAgentText);
          if (event.type === 'task_complete') resultText = hermes ? String(event.data['result'] ?? lastAgentText) : native ? lastAgentText : String(event.data['result'] ?? '');
          else {
            if (event.type === 'error') agentError = true;
            eventQueue.push(event);
          }
        }
      }
      signal();
    };
    const consumeChunk = (chunk: string, stream: 'stdout' | 'stderr') => {
      if (native) {
        let start = 0;
        while (start < chunk.length && !nativeStreamOverflow) {
          const newline = chunk.indexOf('\n', start);
          const stop = newline < 0 ? chunk.length : newline;
          const fragment = chunk.slice(start, stop);
          const pending = stream === 'stdout' ? stdoutPending : stderrPending;
          if (Buffer.byteLength(pending) + Buffer.byteLength(fragment) > 262_144) {
            nativeStreamOverflow = true;
            if (codex) codexState.terminal = 'failed'; else if (opencode) opencodeState.terminal = 'failed'; else hermesState.terminal = 'failed';
            stdoutPending = ''; stderrPending = '';
            eventQueue.push({ type: 'error', data: { message: `${codex ? 'Codex' : opencode ? 'OpenCode' : 'Hermes'} ${stream} record exceeded limit`, code: 'AGENT_EVENT_LIMIT' }, timestamp: Date.now() });
            signal();
            return;
          }
          if (stream === 'stdout') stdoutPending += fragment;
          else stderrPending += fragment;
          if (newline < 0) break;
          consumeLine(stream === 'stdout' ? stdoutPending : stderrPending, stream);
          if (stream === 'stdout') stdoutPending = '';
          else stderrPending = '';
          start = newline + 1;
        }
        return;
      }
      let pending = (stream === 'stdout' ? stdoutPending : stderrPending) + chunk;
      const lines = pending.split('\n');
      pending = lines.pop() ?? '';
      for (const line of lines) consumeLine(line, stream);
      if (stream === 'stdout') stdoutPending = pending;
      else stderrPending = pending;
    };

    try {
      if (this.cancelled.has(task.taskId)) throw new SandboxError('Task interrupted', 'STREAM_ERROR', task.taskId);
      if (task.executionSnapshot && (
        (!native && task.executionSnapshot.templateReference !== this.config.templateId) ||
        task.executionSnapshot.registryVersion !== createHash('sha256').update(task.executionSnapshot.templateReference).digest('hex')
      )) throw new SandboxError('Runtime registry changed after task submission', 'SANDBOX_CREATE_FAILED', task.taskId);
      if (observedAsset) {
        if (!this.assetObserver) throw new SandboxError('Runtime asset observer unavailable', 'SANDBOX_CREATE_FAILED', task.taskId);
        phase = 'asset-control';
        await withinDeadline(() => this.assetObserver!.pre(observedAsset, deadlineAt), deadlineAt);
      }
      if (this.cancelled.has(task.taskId)) throw new SandboxError('Task interrupted', 'STREAM_ERROR', task.taskId);
      remaining();
      phase = 'lifecycle-pending';
      await lifecycle?.pending();
      if (this.cancelled.has(task.taskId)) {
        await lifecycle?.notCreated?.();
        throw new SandboxError('Task interrupted', 'STREAM_ERROR', task.taskId);
      }
      let createBudget: number;
      try { createBudget = remaining(); }
      catch (error) { await lifecycle?.notCreated?.(); throw error; }
      let detached = false;
      phase = 'sandbox-create';
      const creation = this.sandboxFactory.create(task.executionSnapshot?.templateReference ?? this.config.templateId, {
          envs: task.executionSnapshot?.schemaVersion === 4 || native || prepared ? {} : fmEnv,
          timeoutMs: createBudget, networkProfile: prepared ? 'npm-bootstrap-v1' : undefined,
        });
      void creation.then(async (created) => {
        if (!detached) return;
        try {
          await recordKnown(created);
        } catch {
          this.logger.error({ taskId: task.taskId, sandboxId: created.sandboxId }, 'Late sandbox ID persistence failed');
        }
        let killFailed = false;
        try {
          await boundedKill(created);
        } catch { killFailed = true; }
        if (!identityPersisted && knownId) {
          try { await recordKnown(created); } catch { /* Keep the unresolved lifecycle state. */ }
        }
        try { if (identityPersisted) await lifecycle?.cleanup(killFailed ? 'failed' : 'confirmed'); }
        catch { this.logger.error({ taskId: task.taskId, sandboxId: created.sandboxId }, 'Late sandbox cleanup state persistence failed'); }
        if (killFailed || !identityPersisted) {
          this.logger.error({ taskId: task.taskId, sandboxId: created.sandboxId }, 'Late sandbox cleanup failed');
        }
      }, async (error) => {
        if (detached && isDefinitiveCreateRejection(error)) await lifecycle?.notCreated?.();
      }).catch(() => {});
      let createTimer: ReturnType<typeof setTimeout> | undefined;
      try {
        sandbox = await Promise.race([creation, new Promise<never>((_, reject) => {
          createTimer = setTimeout(() => reject(new Error('Create timeout')), remaining());
        })]);
      } catch (error) {
        translatedDiagnostic = failureDiagnostic(error);
        detached = true;
        if (isDefinitiveCreateRejection(error)) await lifecycle?.notCreated?.();
        else await lifecycle?.unknown();
        throw new SandboxError('Could not create private E2B sandbox', 'SANDBOX_CREATE_FAILED', task.taskId);
      } finally {
        if (createTimer) clearTimeout(createTimer);
      }
      phase = 'lifecycle-known';
      if (sandbox.sandboxId) await recordKnown(sandbox);
      else if (prepared || task.executionSnapshot?.schemaVersion === 4 || native) throw new SandboxError('Sandbox ID unavailable', 'SANDBOX_CREATE_FAILED', task.taskId);
      this.active.set(task.taskId, sandbox);
      remaining();
      phase = 'guest-asset-observation';
      if (observedAsset) await withinDeadline(() => this.assetObserver!.guest(observedAsset, sandbox!, deadlineAt), deadlineAt);
      phase = 'executable-before';
      const trustedCodex = codex ? await observeCodexExecutable(sandbox, deadlineAt) : null;
      const trustedOpenCode = opencode ? await observeOpenCodeExecutable(sandbox, deadlineAt) : null;
      const trustedHermes = hermes ? await observeHermesExecutable(sandbox, deadlineAt) : null;
      remaining();
      if (this.cancelled.has(task.taskId)) throw new SandboxError('Task interrupted', 'STREAM_ERROR', task.taskId);

      phase = 'workspace-preflight';
      await ensureWorkspacePaths(sandbox, deadlineAt);

      phase = 'source-staging';
      for (const file of task.files) {
        if (!/^[^/\\.][^/\\]*$/.test(file.name) || file.name.includes('..')) {
          throw new SandboxError('Invalid input file name', 'STREAM_ERROR', task.taskId);
        }
        await withinDeadline(() => sandbox!.files.write(`/workspace/${file.name}`, file.content), deadlineAt);
      }
      await withinDeadline(() => stageHarnessSource(sandbox!, { ...task, deadlineAt }), deadlineAt);
      remaining();
      phase = 'profile/preparation';
      if (prepared) { preparationStarted = true; await lifecycle?.preparation?.('running'); }
      const handoff = material?.recipe
        ? await runPreparation(sandbox, material.recipe, fm.model,
          Math.min(deadlineAt, Date.now() + material.recipe.timeoutMs, Date.now() + (material.preparationMaxMs ?? 0)),
          undefined, beforeDispatch, beforeDispatch, codex ? 'codex' : opencode ? 'opencode' : hermes ? 'hermes' : 'claude-code', Boolean(web))
        : task.executionSnapshot?.schemaVersion === 4 || native
          ? await initializeClaudeProfile(sandbox, fm.model, deadlineAt, beforeDispatch, codex ? 'codex' : opencode ? 'opencode' : hermes ? 'hermes' : 'claude-code', Boolean(web))
          : undefined;
      if (handoff?.reason === 'unmanaged_mcp_config')
        throw new SandboxError('Unmanaged MCP configuration conflicts with managed web', 'WEB_CAPABILITY_FAILED', task.taskId);
      if (handoff && handoff.exitCode !== 0) throw new SandboxError('Preparation failed', 'STREAM_ERROR', task.taskId);
      if (trustedCodex) {
        phase = 'executable-after';
        const selectedCodex = await observeCodexExecutable(sandbox, deadlineAt, handoff ?? {});
        if (selectedCodex.path !== trustedCodex.path || selectedCodex.sha256 !== trustedCodex.sha256)
          throw new SandboxError('Recipe PATH selects an untrusted Codex executable', 'STREAM_ERROR', task.taskId);
      }
      if (trustedOpenCode) {
        phase = 'executable-after';
        const selected = await observeOpenCodeExecutable(sandbox, deadlineAt, handoff ?? {});
        if (selected.path !== trustedOpenCode.path || selected.sha256 !== trustedOpenCode.sha256)
          throw new SandboxError('Recipe PATH selects an untrusted OpenCode executable', 'STREAM_ERROR', task.taskId);
      }
      if (trustedHermes) {
        phase = 'executable-after';
        const selected = await observeHermesExecutable(sandbox, deadlineAt, handoff ?? {});
        if (selected.path !== trustedHermes.path || selected.sha256 !== trustedHermes.sha256)
          throw new SandboxError('Recipe PATH selects an untrusted Hermes executable', 'STREAM_ERROR', task.taskId);
      }
      if (prepared) { preparationSucceeded = true; await lifecycle?.preparation?.('succeeded'); }
      if (this.cancelled.has(task.taskId)) throw new SandboxError('Task interrupted', 'STREAM_ERROR', task.taskId);
      phase = 'managed-probe-write';
      if (probe) await withinDeadline(() => sandbox!.files.write('/tmp/manus-personal-runtime-probe.sh',
        `#!/bin/bash\nset -euo pipefail\nprintf '%s' '${probe.nonce}' > /artifacts/runtime-check.txt\n`), deadlineAt);
      if (!probe) {
        const cwd = handoff?.cwd ?? '/workspace';
        phase = 'native-skill-staging';
        if (codex) await stageCodexSelectedSkill(sandbox, task.harnessSource, cwd, deadlineAt);
        if (opencode) await stageOpenCodeSelectedSkill(sandbox, task.harnessSource, cwd, deadlineAt);
        if (hermes) await stageHermesSelectedSkill(sandbox, task.harnessSource, deadlineAt);
        phase = 'instructions/prompt-write';
        const instructionPath = native ? `${cwd}/AGENTS.md` : '/workspace/CLAUDE.md';
        const priorInstructions = opencode ? await inspectOpenCodeInstructions(sandbox, cwd, deadlineAt) : '';
        if (!hermes) await withinDeadline(() => sandbox!.files.write(instructionPath,
          priorInstructions + (priorInstructions ? '\n\n' : '') + generateClaudeMd(task, this.config.taskTimeoutMs, fm.model, cwd) + (web ? '\nWhen using manus_web search or fetch_content, cite the returned source URLs in your answer and any report saved to /artifacts/. Do not use native WebSearch or WebFetch.\n' : '')), deadlineAt);
      }
      phase = 'instructions/prompt-write';
      let prompt = task.text;
      if (task.files.length) prompt += '\n\nFiles available in /workspace/:\n' + task.files.map((f) => `- ${f.name}`).join('\n');
      if (!probe) prompt += '\n\nSave output files to /artifacts/. Respond in Russian.';
      await withinDeadline(() => sandbox!.files.write('/tmp/prompt.txt', prompt), deadlineAt);
      remaining();
      phase = 'profile-guard';
      if (codex) await guardCodexProfile(sandbox, handoff?.cwd ?? '/workspace', fm.model, Number(fmEnv.FM_CONTEXT_LENGTH), deadlineAt);
      if (opencode) await guardOpenCodeProfile(sandbox, handoff?.cwd ?? '/workspace', fm.model, deadlineAt);
      const hermesNativePrompt = hermes ? await guardHermesProfile(sandbox, handoff?.cwd ?? '/workspace', fm.model, Number(fmEnv.FM_CONTEXT_LENGTH), deadlineAt, handoff?.env) : '';
      if (web) {
        beforeDispatch();
        phase = 'mcp-relay';
        try { relay = await startTaskMcpRelay(sandbox, task.webHost!, deadlineAt); }
        catch { throw new SandboxError('Managed web capability unavailable', 'WEB_CAPABILITY_FAILED', task.taskId); }
        this.relays.set(task.taskId, relay);
        beforeDispatch();
        if (native) {
          phase = 'profile-guard';
          const cwd = handoff?.cwd ?? '/workspace';
          const runtime = codex ? 'codex' : opencode ? 'opencode' : 'hermes';
          await applyManagedWebProfile(sandbox, runtime, relay.endpoint, cwd, fm.model,
            Number(fmEnv.FM_CONTEXT_LENGTH), deadlineAt);
          if (codex) await guardCodexProfile(sandbox, cwd, fm.model, Number(fmEnv.FM_CONTEXT_LENGTH), deadlineAt, relay.endpoint);
          if (opencode) await guardOpenCodeProfile(sandbox, cwd, fm.model, deadlineAt, relay.endpoint);
          if (hermes) await guardHermesProfile(sandbox, cwd, fm.model, Number(fmEnv.FM_CONTEXT_LENGTH), deadlineAt, {}, relay.endpoint);
        }
      }
      const runner = codex ? '/tmp/run-codex.sh' : opencode ? '/tmp/run-opencode.sh' : hermes ? '/tmp/run-hermes.sh' : '/tmp/run-claude.sh';
      phase = 'runner-write';
      await withinDeadline(() => sandbox!.files.write(runner, codex ? codexArgv(handoff ?? {}, fm.model) : opencode ? opencodeArgv(handoff ?? {}, fm.model) : hermes ? hermesArgv(handoff ?? {}, fm.model, hermesNativePrompt + generateClaudeMd(task, this.config.taskTimeoutMs, fm.model, handoff?.cwd ?? '/workspace') + (web ? '\nUse manus_web search and fetch_content when needed and cite returned source URLs in reports saved to /artifacts/.\n' : ''), Boolean(web)) : claudeArgv(handoff, Boolean(web))), deadlineAt);
      phase = 'runner-chmod';
      const chmod = await withinDeadline(() => sandbox!.commands.run(`chmod 700 ${runner}`, { timeoutMs: remaining() }), deadlineAt);
      if (chmod.exitCode !== 0) throw new SandboxError('Could not start agent', 'STREAM_ERROR', task.taskId);
      if (this.cancelled.has(task.taskId)) throw new SandboxError('Task interrupted', 'STREAM_ERROR', task.taskId);
      if (hermes) await verifyHermesPathRestore(sandbox, handoff?.env?.PATH, fm.model, Number(fmEnv.FM_CONTEXT_LENGTH),
        handoff?.cwd ?? '/workspace', deadlineAt, web ? relay?.endpoint : undefined);

      let finished = false;
      phase = 'native-dispatch/wait';
      const cliPromise = withinDeadline(() => { beforeDispatch(); return sandbox!.commands.run(runner, {
        onStdout: (chunk) => consumeChunk(chunk, 'stdout'),
        onStderr: (chunk) => consumeChunk(chunk, 'stderr'),
        timeoutMs: remaining(),
        envs: fmEnv,
      }); }, deadlineAt);
      cliPromise.finally(() => { finished = true; signal(); }).catch(() => {});
      while (!finished || eventQueue.length) {
        while (eventQueue.length) yield eventQueue.shift()!;
        if (!finished) await new Promise<void>((resolve) => { resolveReady = resolve; if (finished || eventQueue.length) signal(); });
      }
      let cliResult;
      try { cliResult = await cliPromise; }
      catch (error) {
        const known = asSandboxError(error);
        if (known) throw known;
        translatedDiagnostic = failureDiagnostic(error);
        throw new SandboxError('Agent process failed', 'AGENT_EXIT_FAILED', task.taskId);
      }
      if (nativeStreamOverflow) throw new SandboxError(codex ? 'Codex native stream record exceeded limit' : opencode ? 'OpenCode native stream record exceeded limit' : 'Hermes native stream record exceeded limit', 'STREAM_ERROR', task.taskId);
      if (stdoutPending) consumeLine(stdoutPending, 'stdout');
      if (stderrPending) consumeLine(stderrPending, 'stderr');
      while (eventQueue.length) yield eventQueue.shift()!;
      if (this.cancelled.has(task.taskId)) throw new SandboxError('Task interrupted', 'STREAM_ERROR', task.taskId);
      if (relay?.failed()) throw new SandboxError('Managed web relay disconnected', 'WEB_CAPABILITY_FAILED', task.taskId);
      if (cliResult.exitCode !== 0) throw new SandboxError('Agent process exited unsuccessfully', 'AGENT_EXIT_FAILED', task.taskId);
      if (agentError) throw new SandboxError('Agent reported an error', 'AGENT_REPORTED_ERROR', task.taskId);
      if (codex && codexState.terminal !== 'completed') throw new SandboxError('Codex finished without verified terminal event', 'STREAM_ERROR', task.taskId);
      if (opencode && opencodeState.terminal !== 'completed') throw new SandboxError('OpenCode finished without verified terminal stop', 'STREAM_ERROR', task.taskId);
      if (hermes && hermesState.terminal !== 'completed') throw new SandboxError('Hermes finished without verified terminal result', 'STREAM_ERROR', task.taskId);
      if (resultText === undefined) throw new SandboxError('Agent finished without a native result', 'STREAM_ERROR', task.taskId);

      phase = 'artifact-collect';
      const artifacts = await this.collector.collect(sandbox);
      if (probe) {
        const expected = Buffer.from(probe.nonce ?? '', 'utf8');
        const exact = artifacts.find((artifact) => artifact.path === 'runtime-check.txt');
        if (!exact || !exact.content.equals(expected)) throw new SandboxError('Runtime check artifact mismatch', 'ARTIFACT_COLLECT_FAILED', task.taskId);
      }
      if (artifacts.some((artifact) => artifact.path.includes(fm.apiKey) || artifact.content.includes(Buffer.from(fm.apiKey)))) {
        throw new SandboxError('Artifact contains a credential', 'ARTIFACT_COLLECT_FAILED', task.taskId);
      }
      phase = 'artifact-persist';
      await persistArtifacts(artifacts);
      yield { type: 'artifacts_ready', data: { files: artifacts.map(({ path, size }) => ({ path, size })) }, timestamp: Date.now() };
      yield { type: 'task_complete', data: { result: resultText }, timestamp: Date.now() };
    } catch (error) {
      if (preparationStarted && !preparationSucceeded) await lifecycle?.preparation?.('failed');
      const publicError = asSandboxError(error);
      this.logger.error({ taskId: task.taskId, runtime: codex ? 'codex' : opencode ? 'opencode' : hermes ? 'hermes' : 'claude', phase,
        code: publicError?.code ?? 'STREAM_ERROR',
        ...(translatedDiagnostic ?? failureDiagnostic(error)) }, 'Sandbox execution failed');
      throw publicError ?? new SandboxError('Sandbox execution failed', 'STREAM_ERROR', task.taskId);
    } finally {
      task.webHost?.revoke();
      await relay?.stop();
      this.relays.delete(task.taskId);
      this.active.delete(task.taskId);
      this.cancelled.delete(task.taskId);
      if (sandbox) {
        const current = sandbox;
        let killFailed = false;
        try {
          const prior = this.interruptKills.get(task.taskId);
          const kill = prior ? prior.catch(() => current.kill()) : current.kill();
          await withinDeadline(kill, Date.now() + 10000);
        } catch { killFailed = true; this.logger.error({ taskId: task.taskId }, 'Sandbox cleanup failed'); }
        if (!identityPersisted && knownId) {
          try { await recordKnown(sandbox); }
          catch { this.logger.error({ taskId: task.taskId, sandboxId: knownId }, 'Sandbox ID persistence failed after cleanup'); }
        }
        try { if (identityPersisted || !knownId) await lifecycle?.cleanup(killFailed ? 'failed' : 'confirmed'); }
        catch { this.logger.error({ taskId: task.taskId }, 'Sandbox cleanup state persistence failed'); }
      }
      this.interruptKills.delete(task.taskId);
    }
  }
}
