import type { Logger } from 'pino';
import type { SandboxConfig, TaskInput, SandboxEvent, Artifact } from '@manusru/shared';
import { parseClaudeStreamJson } from './claude-event-parser.js';
import { generateClaudeMd } from './claude-md-generator.js';
import { ArtifactCollector } from './artifact-collector.js';
import { SandboxError } from './sandbox-error.js';
import { createHash } from 'node:crypto';
import { stageHarnessSource } from './harness-source-staging.js';

export interface E2BSandbox {
  files: { write(path: string, content: string | Buffer): Promise<void>; read(path: string): Promise<string> };
  commands: {
    run(cmd: string, opts?: {
      onStdout?: (data: string) => void;
      onStderr?: (data: string) => void;
      timeoutMs?: number;
    }): Promise<{ stdout: string; stderr: string; exitCode: number }>;
  };
  kill(): Promise<void>;
}

export interface E2BSandboxFactory {
  create(templateId: string, opts: { envs: Record<string, string>; timeoutMs: number }): Promise<E2BSandbox>;
}

export interface FmRuntimeCredential { apiKey: string; model: string }

export class SandboxManager {
  private readonly active = new Map<string, E2BSandbox>();
  private readonly cancelled = new Set<string>();
  private readonly collector: ArtifactCollector;

  constructor(
    private readonly config: SandboxConfig,
    private readonly sandboxFactory: E2BSandboxFactory,
    private readonly logger: Logger,
  ) {
    this.collector = new ArtifactCollector(logger);
  }

  async interrupt(taskId: string): Promise<void> {
    this.cancelled.add(taskId);
    const sandbox = this.active.get(taskId);
    if (sandbox) await sandbox.kill();
  }

  async *createAndExecute(
    task: TaskInput,
    fm: FmRuntimeCredential,
    persistArtifacts: (artifacts: Artifact[]) => Promise<void> = async () => {},
  ): AsyncGenerator<SandboxEvent> {
    if (!fm?.apiKey || !fm.model) throw new SandboxError('FM credentials are missing', 'SANDBOX_CREATE_FAILED', task.taskId);
    let sandbox: E2BSandbox | undefined;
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
      try {
        sandbox = await this.sandboxFactory.create(task.executionSnapshot?.templateReference ?? this.config.templateId, {
          envs: { FM_API_KEY: fm.apiKey, FM_MODEL: fm.model, FM_CONTEXT_LENGTH: '524288' },
          timeoutMs: this.config.taskTimeoutMs,
        });
      } catch {
        throw new SandboxError('Could not create private E2B sandbox', 'SANDBOX_CREATE_FAILED', task.taskId);
      }
      this.active.set(task.taskId, sandbox);
      if (this.cancelled.has(task.taskId)) throw new SandboxError('Task interrupted', 'STREAM_ERROR', task.taskId);

      const safePaths = 'test ! -L /workspace && test ! -L /artifacts';
      const writablePaths = 'test -d /workspace && test -w /workspace && test -d /artifacts && test -w /artifacts';
      const preparationOptions = { timeoutMs: 10_000 };
      if ((await sandbox.commands.run(safePaths, preparationOptions)).exitCode !== 0) {
        throw new SandboxError('Workspace path is unsafe', 'STREAM_ERROR', task.taskId);
      }
      if ((await sandbox.commands.run(writablePaths, preparationOptions)).exitCode !== 0) {
        const repair = await sandbox.commands.run(
          'sudo -n install -d -o "$(id -u)" -g "$(id -g)" -m 700 -- /workspace /artifacts',
          preparationOptions,
        );
        if (repair.exitCode !== 0
          || (await sandbox.commands.run(safePaths, preparationOptions)).exitCode !== 0
          || (await sandbox.commands.run(writablePaths, preparationOptions)).exitCode !== 0) {
          throw new SandboxError('Could not prepare workspace', 'STREAM_ERROR', task.taskId);
        }
      }

      for (const file of task.files) {
        if (!/^[^/\\.][^/\\]*$/.test(file.name) || file.name.includes('..')) {
          throw new SandboxError('Invalid input file name', 'STREAM_ERROR', task.taskId);
        }
        await sandbox.files.write(`/workspace/${file.name}`, file.content);
      }
      await stageHarnessSource(sandbox, task);
      await sandbox.files.write('/workspace/CLAUDE.md', generateClaudeMd(task, this.config.taskTimeoutMs, fm.model));
      let prompt = task.text;
      if (task.files.length) prompt += '\n\nFiles available in /workspace/:\n' + task.files.map((f) => `- ${f.name}`).join('\n');
      prompt += '\n\nSave output files to /artifacts/. Respond in Russian.';
      await sandbox.files.write('/tmp/prompt.txt', prompt);
      await sandbox.files.write('/tmp/run-claude.sh', [
        '#!/bin/bash', 'set -euo pipefail', 'cd /workspace', 'export TERM=dumb', 'export CI=1',
        'exec run-agent -p "$(cat /tmp/prompt.txt)" --output-format stream-json --verbose --dangerously-skip-permissions',
      ].join('\n'));
      const chmod = await sandbox.commands.run('chmod 700 /tmp/run-claude.sh');
      if (chmod.exitCode !== 0) throw new SandboxError('Could not start agent', 'STREAM_ERROR', task.taskId);

      let finished = false;
      const cliPromise = sandbox.commands.run('/tmp/run-claude.sh', {
        onStdout: (chunk) => consumeChunk(chunk, 'stdout'),
        onStderr: (chunk) => consumeChunk(chunk, 'stderr'),
        timeoutMs: this.config.taskTimeoutMs,
      });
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
      this.logger.error({ taskId: task.taskId, code: error instanceof SandboxError ? error.code : 'STREAM_ERROR' }, 'Sandbox execution failed');
      throw error instanceof SandboxError ? error : new SandboxError('Sandbox execution failed', 'STREAM_ERROR', task.taskId);
    } finally {
      this.active.delete(task.taskId);
      this.cancelled.delete(task.taskId);
      if (sandbox) await sandbox.kill().catch(() => this.logger.error({ taskId: task.taskId }, 'Sandbox cleanup failed'));
    }
  }
}
