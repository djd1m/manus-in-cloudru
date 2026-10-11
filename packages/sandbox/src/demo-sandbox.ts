import type { E2BSandboxFactory, E2BSandbox } from './sandbox-manager.js';

/** Explicit local demonstration adapter. It never calls a model or E2B. */
export const demoSandboxFactory: E2BSandboxFactory = {
  async create(): Promise<E2BSandbox> {
    const files = new Map<string, string>();
    let killed = false;
    return {
      files: {
        async write(path, content) { files.set(path, Buffer.isBuffer(content) ? content.toString('utf8') : content); },
        async read(path) {
          const content = files.get(path);
          if (content === undefined) throw new Error('File not found');
          return content;
        },
      },
      commands: {
        async run(cmd, opts) {
          if (killed) throw new Error('Demo sandbox interrupted');
          if (cmd.startsWith('find /artifacts')) {
            const content = files.get('/artifacts/result.md') ?? '';
            return { stdout: `/artifacts/result.md\t${Buffer.byteLength(content)}\n`, stderr: '', exitCode: 0 };
          }
          if (cmd.startsWith('base64 -w0')) {
            return { stdout: Buffer.from(files.get('/artifacts/result.md') ?? '').toString('base64'), stderr: '', exitCode: 0 };
          }
          if (cmd === '/tmp/run-claude.sh') {
            const prompt = files.get('/tmp/prompt.txt') ?? '';
            const result = `Демо-результат для задачи: ${prompt.split('\n')[0] ?? ''}`;
            files.set('/artifacts/result.md', `# Демо-результат\n\n${result}\n`);
            opts?.onStdout?.(JSON.stringify({ type: 'assistant', message: { content: [{ type: 'text', text: 'Демо-агент подготовил результат.' }] } }) + '\n');
            opts?.onStdout?.(JSON.stringify({ type: 'result', result }) + '\n');
          }
          return { stdout: '', stderr: '', exitCode: 0 };
        },
      },
      async kill() { killed = true; },
    };
  },
};
