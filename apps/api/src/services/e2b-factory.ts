import { CommandExitError, Sandbox, type ConnectionOpts } from 'e2b';
import type { E2BSandboxFactory } from '@manusru/sandbox';

export interface PrivateE2BConfig {
  apiKey: string;
  apiUrl: string;
  domain?: string;
  sandboxUrl?: string;
  allowedOutCidrs: string[];
}

type CreateSandbox = (templateId: string, options: {
  envs: Record<string, string>;
  timeoutMs: number;
  apiKey: string;
  apiUrl: string;
  domain?: string;
  sandboxUrl?: string;
  secure: true;
  network: { allowOut: string[]; denyOut: ['0.0.0.0/0']; allowPublicTraffic: false };
}) => Promise<Pick<Sandbox, 'files' | 'commands' | 'kill' | 'sandboxId' | 'getInfo'>>;

export function makePrivateSandboxFactory(
  config: PrivateE2BConfig,
  create: CreateSandbox = (templateId, options) => Sandbox.create(templateId, options),
): E2BSandboxFactory {
  return {
    async killById(sandboxId) { const opts: ConnectionOpts = { apiKey: config.apiKey, apiUrl: config.apiUrl, ...(config.domain ? { domain: config.domain } : {}), ...(config.sandboxUrl ? { sandboxUrl: config.sandboxUrl } : {}) }; await Sandbox.kill(sandboxId, opts); },
    async create(templateId, opts) {
      const sandbox = await create(templateId, {
        envs: opts.envs,
        timeoutMs: opts.timeoutMs,
        apiKey: config.apiKey,
        apiUrl: config.apiUrl,
        ...(config.domain ? { domain: config.domain } : {}),
        ...(config.sandboxUrl ? { sandboxUrl: config.sandboxUrl } : {}),
        secure: true,
        network: {
          allowOut: opts.networkProfile === 'npm-bootstrap-v1' ? ['registry.npmjs.org', '37.44.197.215/32', '8.8.8.8/32'] : config.allowedOutCidrs,
          denyOut: ['0.0.0.0/0'],
          allowPublicTraffic: false,
        },
      });
      return {
        sandboxId: sandbox.sandboxId,
        getInfo: async () => { const info = await sandbox.getInfo(); return { templateId: info.templateId }; },
        files: {
          write: async (path, content) => {
            await sandbox.files.write(path, typeof content === 'string' ? content : new Blob([Uint8Array.from(content)]));
          },
          read: (path) => sandbox.files.read(path),
        },
        commands: {
          startBackground: async (cmd, options) => {
            const handle = await sandbox.commands.run(cmd, { ...options, stdin: true, background: true });
            return { pid: handle.pid, sendStdin: (data: string) => handle.sendStdin(data),
              wait: () => handle.wait(), kill: () => handle.kill(), disconnect: () => handle.disconnect() };
          },
          run: async (cmd, options) => {
            try {
              const result = await sandbox.commands.run(cmd, options);
              return { stdout: result.stdout, stderr: result.stderr, exitCode: result.exitCode ?? 1 };
            } catch (error) {
              if (error instanceof CommandExitError) {
                return { stdout: error.stdout, stderr: error.stderr, exitCode: error.exitCode };
              }
              throw error;
            }
          },
        },
        kill: async () => { await sandbox.kill(); },
      };
    },
  };
}
