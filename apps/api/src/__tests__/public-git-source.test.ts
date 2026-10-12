import { describe, expect, it } from 'vitest';
import { ExternalSourceFetch } from '../services/external-source-fetch.js';
import { resolvePublicGitSource } from '../services/public-git-source.js';

const commit = '8'.repeat(40);
function fixture(responses: Record<string, unknown>) {
  const seen: string[] = [];
  const factory = (hosts: Set<string>) => new ExternalSourceFetch(hosts, {
    resolve: async () => [{ address: '8.8.8.8', family: 4 }],
    connect: async (url, address) => {
      expect(address.address).toBe('8.8.8.8');
      seen.push(url.toString());
      const result = responses[url.toString()];
      if (result === undefined) return { status: 404, headers: {}, body: Buffer.alloc(0) };
      return { status: 200, headers: {}, body: Buffer.isBuffer(result) ? result : Buffer.from(JSON.stringify(result)) };
    },
  });
  return { factory, seen };
}
describe('public Git pinning', () => {
  it('resolves a plain GitHub URL from provider default branch then downloads only by commit', async () => {
    const f = fixture({
      'https://api.github.com/repos/owner/repo': { default_branch: 'main' },
      'https://api.github.com/repos/owner/repo/commits/main': { sha: commit },
      [`https://codeload.github.com/owner/repo/zip/${commit}`]: Buffer.from('archive'),
    });
    const result = await resolvePublicGitSource('https://github.com/owner/repo', f.factory);
    expect(result.resolvedCommit).toBe(commit);
    expect(result.archive.toString()).toBe('archive');
    expect(f.seen.at(-1)).toBe(`https://codeload.github.com/owner/repo/zip/${commit}`);
  });
  it('resolves a branch tree URL with a sibling path and refuses ambiguous slash refs', async () => {
    const f = fixture({
      'https://api.github.com/repos/owner/repo/commits/main': { sha: commit },
      [`https://codeload.github.com/owner/repo/zip/${commit}`]: Buffer.from('archive'),
    });
    const result = await resolvePublicGitSource('https://github.com/owner/repo/tree/main/docs', f.factory);
    expect(result.selectedDirectory).toBe('docs');
    const ambiguous = fixture({
      'https://api.github.com/repos/owner/repo/commits/main': { sha: commit },
      'https://api.github.com/repos/owner/repo/commits/main%2Fdocs': { sha: commit },
    });
    await expect(resolvePublicGitSource('https://github.com/owner/repo/tree/main/docs', ambiguous.factory)).rejects.toThrow('Неоднозначная');
  });
  it('pins GitLab subgroup default branch through its API', async () => {
    const project = 'https://gitlab.com/api/v4/projects/group%2Fsub%2Frepo';
    const f = fixture({
      [project]: { default_branch: 'develop' },
      [`${project}/repository/commits/develop`]: { id: commit },
      [`${project}/repository/archive.zip?sha=${commit}`]: Buffer.from('archive'),
    });
    const result = await resolvePublicGitSource('https://gitlab.com/group/sub/repo', f.factory);
    expect(result.resolvedCommit).toBe(commit);
    expect(f.seen.at(-1)).toBe(`${project}/repository/archive.zip?sha=${commit}`);
  });
  it('accepts a GitLab tree URL with a tag and selected directory', async () => {
    const project = 'https://gitlab.com/api/v4/projects/group%2Frepo';
    const f = fixture({
      [`${project}/repository/commits/v1`]: { id: commit },
      [`${project}/repository/archive.zip?sha=${commit}`]: Buffer.from('archive'),
    });
    const result = await resolvePublicGitSource('https://gitlab.com/group/repo/-/tree/v1/docs', f.factory);
    expect(result.selectedDirectory).toBe('docs');
    expect(result.resolvedCommit).toBe(commit);
  });
  it('retains the first branch commit even if the ref moves during inspection', async () => {
    const first = 'a'.repeat(40), moved = 'b'.repeat(40);
    let reads = 0;
    const requested: string[] = [];
    const factory = (hosts: Set<string>) => new ExternalSourceFetch(hosts, {
      resolve: async () => [{ address: '8.8.8.8', family: 4 }],
      connect: async (url) => {
        requested.push(url.toString());
        if (url.pathname.endsWith('/commits/main')) return { status: 200, headers: {}, body: Buffer.from(JSON.stringify({ sha: ++reads === 1 ? first : moved })) };
        if (url.pathname.endsWith(`/zip/${first}`)) return { status: 200, headers: {}, body: Buffer.from('pinned') };
        return { status: 404, headers: {}, body: Buffer.alloc(0) };
      },
    });
    const result = await resolvePublicGitSource('https://github.com/owner/repo/tree/main/docs', factory);
    expect(result.resolvedCommit).toBe(first);
    expect(result.archive.toString()).toBe('pinned');
    expect(reads).toBe(1);
    expect(requested.at(-1)).toContain(first);
  });
  it('refuses only tree paths that exceed the shared request budget for every prefix', async () => {
    const f = fixture({});
    await expect(resolvePublicGitSource('https://github.com/owner/repo/tree/a/b/c/d/e/f/g/h', f.factory)).rejects.toThrow('длинной ссылке');
    expect(f.seen).toHaveLength(0);
  });
  it('accepts a full commit with a deep subdirectory without ref ambiguity probes', async () => {
    const f = fixture({ [`https://codeload.github.com/owner/repo/zip/${commit}`]: Buffer.from('archive') });
    const result = await resolvePublicGitSource(`https://github.com/owner/repo/tree/${commit}/a/b/c/d`, f.factory);
    expect(result.selectedDirectory).toBe('a/b/c/d');
    expect(result.resolvedCommit).toBe(commit);
    expect(f.seen).toEqual([`https://codeload.github.com/owner/repo/zip/${commit}`]);
  });
  it('checks all viable prefixes for a deep ordinary branch URL', async () => {
    const f = fixture({
      'https://api.github.com/repos/owner/repo/commits/main': { sha: commit },
      [`https://codeload.github.com/owner/repo/zip/${commit}`]: Buffer.from('archive'),
    });
    const result = await resolvePublicGitSource('https://github.com/owner/repo/tree/main/docs/guides/team/setup', f.factory);
    expect(result.selectedDirectory).toBe('docs/guides/team/setup');
    expect(f.seen).toHaveLength(6);
  });
  it('resolves an annotated tag or a full commit URL through the provider commit endpoint', async () => {
    const f = fixture({
      'https://api.github.com/repos/owner/repo/commits/v1.0': { sha: commit },
      [`https://api.github.com/repos/owner/repo/commits/${commit}`]: { sha: commit },
      [`https://codeload.github.com/owner/repo/zip/${commit}`]: Buffer.from('archive'),
    });
    expect((await resolvePublicGitSource('https://github.com/owner/repo/tree/v1.0', f.factory)).resolvedCommit).toBe(commit);
    expect((await resolvePublicGitSource(`https://github.com/owner/repo/tree/${commit}`, f.factory)).resolvedCommit).toBe(commit);
    expect(f.seen.filter((url) => url.includes('/zip/'))).toHaveLength(2);
  });
});
