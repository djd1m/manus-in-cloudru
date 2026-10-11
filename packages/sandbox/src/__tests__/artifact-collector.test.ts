import { describe, it, expect, vi } from 'vitest';
import type { Logger } from 'pino';
import { ArtifactCollector } from '../artifact-collector.js';

const collector = new ArtifactCollector({ info: vi.fn() } as unknown as Logger);

function sandbox(listing: string, data = Buffer.from([0, 255, 1])) {
  return { commands: { run: vi.fn(async (cmd: string) => {
    if (cmd.startsWith('find ')) return { stdout: listing, stderr: '', exitCode: 0 };
    return { stdout: data.toString('base64'), stderr: '', exitCode: 0 };
  }) } };
}

describe('ArtifactCollector', () => {
  it('returns binary content and a path relative to /artifacts', async () => {
    const files = await collector.collect(sandbox('/artifacts/report.bin\t3\n'));
    expect(files).toEqual([{ path: 'report.bin', size: 3, content: Buffer.from([0, 255, 1]) }]);
  });

  it('rejects traversal and oversized files before reading content', async () => {
    const traversal = sandbox('/artifacts/../private\t3\n');
    await expect(collector.collect(traversal)).rejects.toThrow('path or size');
    expect(traversal.commands.run).toHaveBeenCalledTimes(1);
    await expect(collector.collect(sandbox('/artifacts/large\t10485761\n'))).rejects.toThrow('path or size');
  });

  it('fails when file changes during collection', async () => {
    await expect(collector.collect(sandbox('/artifacts/report.bin\t4\n'))).rejects.toThrow('size changed');
  });

  it('returns no artifacts for an empty directory', async () => {
    expect(await collector.collect(sandbox(''))).toEqual([]);
  });
});
