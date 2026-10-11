import type { Logger } from 'pino';
import type { Artifact } from '@manusru/shared';

interface SandboxCommands {
  commands: { run(cmd: string): Promise<{ stdout: string; stderr: string; exitCode: number }> };
}

const MAX_FILES = 20;
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_TOTAL_BYTES = 30 * 1024 * 1024;

function shellQuote(value: string): string {
  return `'${value.replaceAll("'", "'\"'\"'")}'`;
}

export class ArtifactCollector {
  constructor(private readonly logger: Logger) {}

  async collect(sandbox: SandboxCommands): Promise<Artifact[]> {
    const listing = await sandbox.commands.run("find /artifacts -type f -printf '%p\\t%s\\n'");
    if (listing.exitCode !== 0) throw new Error('Artifact listing failed');
    const lines = listing.stdout.split('\n').filter(Boolean);
    if (lines.length > MAX_FILES) throw new Error('Too many artifacts');
    const files: Artifact[] = [];
    let total = 0;
    for (const line of lines) {
      const separator = line.lastIndexOf('\t');
      if (separator < 0) throw new Error('Invalid artifact listing');
      const absolute = line.slice(0, separator);
      const path = absolute.slice('/artifacts/'.length);
      const size = Number(line.slice(separator + 1));
      if (!absolute.startsWith('/artifacts/') || !path || path.includes('..') || /[\x00-\x1f\x7f]/.test(path)
        || !Number.isSafeInteger(size) || size < 0 || size > MAX_FILE_BYTES || total + size > MAX_TOTAL_BYTES) {
        throw new Error('Artifact violates path or size limit');
      }
      const output = await sandbox.commands.run(`base64 -w0 -- ${shellQuote(absolute)}`);
      if (output.exitCode !== 0) throw new Error('Artifact read failed');
      const content = Buffer.from(output.stdout.trim(), 'base64');
      if (content.length !== size) throw new Error('Artifact size changed while collecting');
      files.push({ path, size, content });
      total += size;
    }
    this.logger.info({ count: files.length, bytes: total }, 'Artifacts collected');
    return files;
  }
}
