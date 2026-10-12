import { ExternalSourceFetch } from './external-source-fetch.js';
import { SourceInputError } from './harness-archive.js';

export interface ResolvedPublicGit { archive: Buffer; sourceRef: string; resolvedCommit: string; selectedDirectory?: string }
const sha = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i;
const component = /^(?!\.{1,2}$)[A-Za-z0-9_.-]{1,100}$/;
function parseJson(bytes: Buffer): Record<string, unknown> { try { const value = JSON.parse(bytes.toString('utf8')); if (!value || Array.isArray(value) || typeof value !== 'object') throw 0; return value; } catch { throw new SourceInputError('Некорректные метаданные Git'); } }
function commitId(value: unknown) { if (typeof value !== 'string' || !sha.test(value)) throw new SourceInputError('Поставщик вернул некорректный commit'); return value.toLowerCase(); }
function encode(value: string) { return encodeURIComponent(value); }
export async function resolvePublicGitSource(sourceUrl: string, transportFactory = (hosts: Set<string>) => new ExternalSourceFetch(hosts)): Promise<ResolvedPublicGit> {
  if (sourceUrl.length > 2048) throw new SourceInputError('Ссылка слишком длинная');
  let url: URL; try { url = new URL(sourceUrl); } catch { throw new SourceInputError('Неверная ссылка'); }
  if (url.protocol !== 'https:' || url.port || url.username || url.password || url.search || url.hash || !['github.com','gitlab.com'].includes(url.hostname)) throw new SourceInputError('Поддерживаются публичные GitHub и GitLab.com HTTPS-ссылки без параметров');
  const parts = url.pathname.replace(/\/$/, '').split('/').filter(Boolean);
  const github = url.hostname === 'github.com';
  const marker = github ? 2 : parts.findIndex((part, i) => i >= 2 && part === '-');
  const projectParts = github ? parts.slice(0,2) : parts.slice(0, marker < 0 ? undefined : marker);
  if (projectParts.length < 2 || projectParts.length > 8 || !projectParts.every((p) => component.test(p))) throw new SourceInputError('Неверный путь репозитория');
  const tree = github ? parts[2] === 'tree' : marker >= 0 && parts[marker + 1] === 'tree';
  const extra = tree ? parts.slice(github ? 3 : marker + 2) : [];
  if ((github ? parts.length > 2 : marker >= 0) && !tree) throw new SourceInputError('Поддерживается ссылка на репозиторий или дерево');
  let decodedExtra: string[];
  try { decodedExtra = extra.map(decodeURIComponent); } catch { throw new SourceInputError('Неверный путь ссылки'); }
  if (decodedExtra.some((p) => p.split('/').some((part) => !component.test(part)))) throw new SourceInputError('Неверный путь ссылки');
  const owner = projectParts[0], repo = projectParts[projectParts.length - 1].replace(/\.git$/i, '');
  if (!repo || !component.test(repo)) throw new SourceInputError('Неверный путь репозитория');
  const transport = transportFactory(new Set(github ? ['api.github.com','codeload.github.com'] : ['gitlab.com']));
  const api = github ? `https://api.github.com/repos/${encode(owner)}/${encode(repo)}` : `https://gitlab.com/api/v4/projects/${encode([...projectParts.slice(0,-1), repo].join('/'))}`;
  let ref: string | undefined; let selectedDirectory: string | undefined; let resolvedCommit: string | undefined;
  if (tree) {
    if (!extra.length) throw new SourceInputError('В ссылке дерева нет ветки или тега');
    if (sha.test(decodedExtra[0])) {
      ref = decodedExtra[0];
      resolvedCommit = commitId(ref);
      selectedDirectory = decodedExtra.slice(1).join('/') || undefined;
    } else if (extra.length === 1) ref = decodedExtra[0];
    else {
      // A branch may contain slashes. All prefixes must be examined before
      // selecting one; leave one of eight transport requests for the archive.
      if (extra.length > 7) throw new SourceInputError('Невозможно однозначно определить ветку и путь в длинной ссылке');
      const choices: Array<{ref: string; path: string; commit: string}> = [];
      for (let n = 1; n <= extra.length; n++) {
        const candidate = decodedExtra.slice(0,n).join('/');
        try {
          const endpoint = github ? `${api}/commits/${encode(candidate)}` : `${api}/repository/commits/${encode(candidate)}`;
          const data = parseJson(await transport.get(endpoint, true));
          choices.push({ ref: candidate, path: decodedExtra.slice(n).join('/'), commit: commitId(github ? data.sha : data.id) });
        } catch (e) { if (!(e instanceof SourceInputError) || !e.message.includes('не найден')) throw e; }
      }
      if (choices.length !== 1) throw new SourceInputError(choices.length ? 'Неоднозначная ветка и путь в ссылке' : 'Ветка или тег не найдены');
      ref = choices[0].ref; selectedDirectory = choices[0].path || undefined; resolvedCommit = choices[0].commit;
    }
  } else {
    const data = parseJson(await transport.get(api, true));
    const branch = data.default_branch;
    if (typeof branch !== 'string' || !branch || branch.length > 200) throw new SourceInputError('Не удалось определить основную ветку');
    ref = branch;
  }
  if (!resolvedCommit) {
    const commitMeta = parseJson(await transport.get(github ? `${api}/commits/${encode(ref!)}` : `${api}/repository/commits/${encode(ref!)}`, true));
    resolvedCommit = commitId(github ? commitMeta.sha : commitMeta.id);
  }
  const archiveUrl = github ? `https://codeload.github.com/${encode(owner)}/${encode(repo)}/zip/${resolvedCommit}` : `${api}/repository/archive.zip?sha=${resolvedCommit}`;
  const archive = await transport.get(archiveUrl, false);
  return { archive, sourceRef: `${url.origin}${url.pathname} (ref: ${ref})`, resolvedCommit, selectedDirectory };
}
