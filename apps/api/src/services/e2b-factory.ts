import { CommandExitError, Sandbox } from 'e2b';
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
}) => Promise<Pick<Sandbox, 'files' | 'commands' | 'kill'>>;

export function makePrivateSandboxFactory(
  config: PrivateE2BConfig,
  create: CreateSandbox = (templateId, options) => Sandbox.create(templateId, options),
): E2BSandboxFactory {
  return {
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
          allowOut: config.allowedOutCidrs,
          denyOut: ['0.0.0.0/0'],
          allowPublicTraffic: false,
        },
      });
      return {
        files: {
          write: async (path, content) => {
            await sandbox.files.write(path, typeof content === 'string' ? content : new Blob([Uint8Array.from(content)]));
          },
          read: (path) => sandbox.files.read(path),
        },
        commands: {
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
