import type { Logger } from 'pino';
import type { SandboxConfig, TaskInput, SandboxEvent, Artifact } from '@manusru/shared';
import { parseClaudeStreamJson } from './claude-event-parser.js';
import { generateClaudeMd } from './claude-md-generator.js';
import { ArtifactCollector } from './artifact-collector.js';
import { SandboxError } from './sandbox-error.js';
import { createHash } from 'node:crypto';
import { stageHarnessSource } from './harness-source-staging.js';
import { runPreparation } from './harness-preparation.js';
import { isDefinitiveCreateRejection } from './create-outcome.js';
import { withinDeadline } from './deadline.js';

function shellQuote(value: string) { return "'" + value.replaceAll("'", "'\\''") + "'"; }
async function boundedKill(sandbox: E2BSandbox) {
  await withinDeadline(() => sandbox.kill(), Date.now() + 10000);
}

export interface E2BSandbox {
  sandboxId?: string;
  getInfo?(): Promise<{ templateId: string }>;
  files: { write(path: string, content: string | Buffer): Promise<void>; read(path: string): Promise<string> };
  commands: {
    run(cmd: string, opts?: {
      onStdout?: (data: string) => void;
      onStderr?: (data: string) => void;
      timeoutMs?: number;
      envs?: Record<string, string>;
    }): Promise<{ stdout: string; stderr: string; exitCode: number }>;
  };
  kill(): Promise<void>;
}

export interface E2BSandboxFactory {
  create(templateId: string, opts: { envs: Record<string, string>; timeoutMs: number; networkProfile?: 'npm-bootstrap-v1' }): Promise<E2BSandbox>;
  killById?(sandboxId: string): Promise<void>;
}

export interface FmRuntimeCredential { apiKey: string; model: string }

export class SandboxManager {
  private readonly active = new Map<string, E2BSandbox>();
  private readonly cancelled = new Set<string>();
  private readonly interruptKills = new Map<string, Promise<void>>();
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
    const sandbox = this.active.get(taskId);
    if (sandbox) {
      const kill = boundedKill(sandbox);
      this.interruptKills.set(taskId, kill);
      await kill;
    }
  }

  async *createAndExecute(
    task: TaskInput,
    fm: FmRuntimeCredential,
    persistArtifacts: (artifacts: Artifact[]) => Promise<void> = async () => {},
    lifecycle?: { pending(): Promise<void>; notCreated?(): Promise<void>; known(id: string): Promise<void>; unknown(): Promise<void>; cleanup(state: 'confirmed' | 'failed'): Promise<void>; preparation?(state: 'running' | 'succeeded' | 'failed'): Promise<void> },
  ): AsyncGenerator<SandboxEvent> {
    if (!fm?.apiKey || !fm.model) throw new SandboxError('FM credentials are missing', 'SANDBOX_CREATE_FAILED', task.taskId);
    let sandbox: E2BSandbox | undefined;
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
    const recipeSnapshot = task.executionSnapshot?.schemaVersion === 3 ? task.executionSnapshot : null;
    const prepared = recipeSnapshot !== null;
    let preparationStarted = false;
    let preparationSucceeded = false;
    const eventQueue: SandboxEvent[] = [];
    let resolveReady: (() => void) | undefined;
    let stdoutPending = '';
    let stderrPending = '';
    let resultText: string | undefined;
    let agentError = false;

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
        for (const event of parseClaudeStreamJson(line)) {
          event.data = redactValue(event.data) as Record<string, unknown>;
          if (event.type === 'task_complete') resultText = String(event.data['result'] ?? '');
          else {
            if (event.type === 'error') agentError = true;
            eventQueue.push(event);
          }
        }
      }
      signal();
    };
    const consumeChunk = (chunk: string, stream: 'stdout' | 'stderr') => {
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
        task.executionSnapshot.templateReference !== this.config.templateId ||
        task.executionSnapshot.registryVersion !== createHash('sha256').update(this.config.templateId).digest('hex')
      )) throw new SandboxError('Runtime registry changed after task submission', 'SANDBOX_CREATE_FAILED', task.taskId);
      if (prepared) {
        if (!this.assetObserver) throw new SandboxError('Runtime asset observer unavailable', 'SANDBOX_CREATE_FAILED', task.taskId);
        await withinDeadline(() => this.assetObserver!.pre(recipeSnapshot!.asset, deadlineAt), deadlineAt);
      }
      if (this.cancelled.has(task.taskId)) throw new SandboxError('Task interrupted', 'STREAM_ERROR', task.taskId);
      remaining();
      await lifecycle?.pending();
      if (this.cancelled.has(task.taskId)) {
        await lifecycle?.notCreated?.();
        throw new SandboxError('Task interrupted', 'STREAM_ERROR', task.taskId);
      }
      let createBudget: number;
      try { createBudget = remaining(); }
      catch (error) { await lifecycle?.notCreated?.(); throw error; }
      let detached = false;
      const creation = this.sandboxFactory.create(task.executionSnapshot?.templateReference ?? this.config.templateId, {
          envs: prepared ? {} : { FM_API_KEY: fm.apiKey, FM_MODEL: fm.model, FM_CONTEXT_LENGTH: '524288' },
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
        detached = true;
        if (isDefinitiveCreateRejection(error)) await lifecycle?.notCreated?.();
        else await lifecycle?.unknown();
        throw new SandboxError('Could not create private E2B sandbox', 'SANDBOX_CREATE_FAILED', task.taskId);
      } finally {
        if (createTimer) clearTimeout(createTimer);
      }
      if (sandbox.sandboxId) await recordKnown(sandbox);
      else if (prepared) throw new SandboxError('Sandbox ID unavailable', 'SANDBOX_CREATE_FAILED', task.taskId);
      this.active.set(task.taskId, sandbox);
      remaining();
      if (prepared) await withinDeadline(() => this.assetObserver!.guest(recipeSnapshot!.asset, sandbox!, deadlineAt), deadlineAt);
      remaining();
      if (this.cancelled.has(task.taskId)) throw new SandboxError('Task interrupted', 'STREAM_ERROR', task.taskId);

      const safePaths = 'test ! -L /workspace && test ! -L /artifacts';
      const writablePaths = 'test -d /workspace && test -w /workspace && test -d /artifacts && test -w /artifacts';
      const preparationOptions = { timeoutMs: Math.min(10_000, remaining()) };
      if ((await withinDeadline(() => sandbox!.commands.run(safePaths, preparationOptions), deadlineAt)).exitCode !== 0) {
        throw new SandboxError('Workspace path is unsafe', 'STREAM_ERROR', task.taskId);
      }
      if ((await withinDeadline(() => sandbox!.commands.run(writablePaths, preparationOptions), deadlineAt)).exitCode !== 0) {
        const repair = await withinDeadline(() => sandbox!.commands.run(
          'sudo -n install -d -o "$(id -u)" -g "$(id -g)" -m 700 -- /workspace /artifacts',
          preparationOptions,
        ), deadlineAt);
        if (repair.exitCode !== 0
          || (await withinDeadline(() => sandbox!.commands.run(safePaths, preparationOptions), deadlineAt)).exitCode !== 0
          || (await withinDeadline(() => sandbox!.commands.run(writablePaths, preparationOptions), deadlineAt)).exitCode !== 0) {
          throw new SandboxError('Could not prepare workspace', 'STREAM_ERROR', task.taskId);
        }
      }

      for (const file of task.files) {
        if (!/^[^/\\.][^/\\]*$/.test(file.name) || file.name.includes('..')) {
          throw new SandboxError('Invalid input file name', 'STREAM_ERROR', task.taskId);
        }
        await withinDeadline(() => sandbox!.files.write(`/workspace/${file.name}`, file.content), deadlineAt);
      }
      await withinDeadline(() => stageHarnessSource(sandbox!, { ...task, deadlineAt }), deadlineAt);
      remaining();
      if (prepared) { preparationStarted = true; await lifecycle?.preparation?.('running'); }
      const handoff = prepared && task.executionSnapshot?.schemaVersion === 3
        ? await runPreparation(sandbox, task.executionSnapshot.recipe, task.executionSnapshot.modelId, Math.min(deadlineAt, Date.now() + task.executionSnapshot.recipe.timeoutMs, Date.now() + task.executionSnapshot.preparationMaxMs))
        : undefined;
      if (handoff && handoff.exitCode !== 0) throw new SandboxError('Preparation failed', 'STREAM_ERROR', task.taskId);
      if (prepared) { preparationSucceeded = true; await lifecycle?.preparation?.('succeeded'); }
      if (this.cancelled.has(task.taskId)) throw new SandboxError('Task interrupted', 'STREAM_ERROR', task.taskId);
      await withinDeadline(() => sandbox!.files.write('/workspace/CLAUDE.md', generateClaudeMd(task, this.config.taskTimeoutMs, fm.model)), deadlineAt);
      let prompt = task.text;
      if (task.files.length) prompt += '\n\nFiles available in /workspace/:\n' + task.files.map((f) => `- ${f.name}`).join('\n');
      prompt += '\n\nSave output files to /artifacts/. Respond in Russian.';
      await withinDeadline(() => sandbox!.files.write('/tmp/prompt.txt', prompt), deadlineAt);
      remaining();
      await withinDeadline(() => sandbox!.files.write('/tmp/run-claude.sh', [
        '#!/bin/bash', 'set -euo pipefail', handoff?.cwd ? 'cd ' + shellQuote(handoff.cwd) : 'cd /workspace',
        ...(!handoff?.env || !Object.hasOwn(handoff.env, 'TERM') ? ['export TERM=dumb'] : []),
        ...(!handoff?.env || !Object.hasOwn(handoff.env, 'CI') ? ['export CI=1'] : []),
        prepared ? 'exec /usr/bin/python3 /opt/e2b-agent/run-agent.py -p "$(cat /tmp/prompt.txt)" --output-format stream-json --verbose --dangerously-skip-permissions'
          : 'exec run-agent -p "$(cat /tmp/prompt.txt)" --output-format stream-json --verbose --dangerously-skip-permissions',
      ].join('\n')), deadlineAt);
      const chmod = await withinDeadline(() => sandbox!.commands.run('chmod 700 /tmp/run-claude.sh', { timeoutMs: remaining() }), deadlineAt);
      if (chmod.exitCode !== 0) throw new SandboxError('Could not start agent', 'STREAM_ERROR', task.taskId);
      if (this.cancelled.has(task.taskId)) throw new SandboxError('Task interrupted', 'STREAM_ERROR', task.taskId);

      let finished = false;
      const cliPromise = withinDeadline(() => sandbox!.commands.run('/tmp/run-claude.sh', {
        onStdout: (chunk) => consumeChunk(chunk, 'stdout'),
        onStderr: (chunk) => consumeChunk(chunk, 'stderr'),
        timeoutMs: remaining(),
        ...(handoff ? { envs: { ...handoff.env, FM_API_KEY: fm.apiKey, FM_MODEL: fm.model, FM_CONTEXT_LENGTH: '196608' } } : {}),
      }), deadlineAt);
      cliPromise.finally(() => { finished = true; signal(); }).catch(() => {});
      while (!finished || eventQueue.length) {
        while (eventQueue.length) yield eventQueue.shift()!;
        if (!finished) await new Promise<void>((resolve) => { resolveReady = resolve; if (finished || eventQueue.length) signal(); });
      }
      let cliResult;
      try { cliResult = await cliPromise; }
      catch { throw new SandboxError('Agent process failed', 'AGENT_EXIT_FAILED', task.taskId); }
      if (stdoutPending) consumeLine(stdoutPending, 'stdout');
      if (stderrPending) consumeLine(stderrPending, 'stderr');
      while (eventQueue.length) yield eventQueue.shift()!;
      if (this.cancelled.has(task.taskId)) throw new SandboxError('Task interrupted', 'STREAM_ERROR', task.taskId);
      if (cliResult.exitCode !== 0) throw new SandboxError('Agent process exited unsuccessfully', 'AGENT_EXIT_FAILED', task.taskId);
      if (agentError) throw new SandboxError('Agent reported an error', 'AGENT_REPORTED_ERROR', task.taskId);
      if (resultText === undefined) {
        try { resultText = redact(await sandbox.files.read('/artifacts/summary.md')); }
        catch { throw new SandboxError('Agent finished without a result', 'STREAM_ERROR', task.taskId); }
      }

      const artifacts = await this.collector.collect(sandbox);
      if (artifacts.some((artifact) => artifact.path.includes(fm.apiKey) || artifact.content.includes(Buffer.from(fm.apiKey)))) {
        throw new SandboxError('Artifact contains a credential', 'ARTIFACT_COLLECT_FAILED', task.taskId);
      }
      await persistArtifacts(artifacts);
      yield { type: 'artifacts_ready', data: { files: artifacts.map(({ path, size }) => ({ path, size })) }, timestamp: Date.now() };
      yield { type: 'task_complete', data: { result: resultText }, timestamp: Date.now() };
    } catch (error) {
      if (preparationStarted && !preparationSucceeded) await lifecycle?.preparation?.('failed');
      this.logger.error({ taskId: task.taskId, code: error instanceof SandboxError ? error.code : 'STREAM_ERROR' }, 'Sandbox execution failed');
      throw error instanceof SandboxError ? error : new SandboxError('Sandbox execution failed', 'STREAM_ERROR', task.taskId);
    } finally {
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
