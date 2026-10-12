'use client';
import { useEffect, useRef, useState } from 'react';
import { api, ApiError } from '@/lib/api-client';
import type { HarnessImportPreview } from '@/types/api';
import { Button } from '@/components/ui/button';

export function HarnessImportDialog({ onAdded, target }: { onAdded: () => Promise<void>; target?: { targetHarnessId: string; expectedRevisionId: string; expectedName: string } }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Array<{ id: string; name: string }>>([]);
  const [url, setUrl] = useState('');
  const [preview, setPreview] = useState<HarnessImportPreview | null>(null);
  const [name, setName] = useState('');
  const [entry, setEntry] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const first = useRef<HTMLInputElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const confirmedButton = useRef<HTMLButtonElement>(null);
  const generation = useRef(0);
  const openState = useRef(false);
  function show() { openState.current = true; setOpen(true); }
  function ticket(id?: string) {
    const next = new URL(window.location.href);
    if (id) next.searchParams.set('importPreview', id);
    else next.searchParams.delete('importPreview');
    window.history.replaceState(window.history.state, '', next.pathname + next.search + next.hash);
  }
  useEffect(() => {
    if (!open) return;
    const current = generation.current;
    void api.imports.catalog().then((v) => { if (generation.current === current) setItems(v.items); })
      .catch(() => { if (generation.current === current) setError('Каталог недоступен'); });
  }, [open]);
  useEffect(() => { if (open) (preview?.confirmedHarnessId ? confirmedButton.current : preview ? nameInput.current : first.current)?.focus(); }, [open, preview]);
  useEffect(() => {
    const id = new URL(window.location.href).searchParams.get('importPreview');
    if (!id) return;
    const current = generation.current;
    void api.imports.get(id).then((result) => {
      if (generation.current !== current || result.targetHarnessId !== (target?.targetHarnessId ?? null)) return;
      show(); setPreview(result); setName(result.confirmedSelection?.displayName ?? result.proposedName); setEntry(result.confirmedSelection?.selectedSourceEntries[0] ?? (result.source.manifest.candidates.length === 1 ? result.source.manifest.candidates[0] : ''));
    }).catch(() => { if (!target && generation.current === current) { ticket(); show(); setError('Просмотр источника истёк или недоступен. Выберите источник снова.'); } });
    return () => { generation.current++; };
  }, [target?.targetHarnessId]);
  function close() { const current = ++generation.current; openState.current = false; ticket(); setOpen(false); setPreview(null); setError(null); setBusy(false); setTimeout(() => { if (generation.current === current && !openState.current) trigger.current?.focus(); }, 0); }
  async function run(action: () => Promise<HarnessImportPreview>) {
    const current = ++generation.current;
    setBusy(true); setError(null);
    try { const result = await action(); if (generation.current !== current) return; ticket(result.id); setPreview(result); setName(result.proposedName); setEntry(result.source.manifest.candidates.length === 1 ? result.source.manifest.candidates[0] : ''); }
    catch (e) { if (generation.current === current) setError(e instanceof ApiError ? e.message : 'Не удалось загрузить источник'); }
    finally { if (generation.current === current) setBusy(false); }
  }
  async function confirm() {
    if (!preview) return;
    const current = ++generation.current;
    setBusy(true); setError(null);
    try {
      await api.imports.confirm(preview.id, preview.source.contentDigest, name, entry ? [entry] : []);
      if (generation.current !== current) return;
      await onAdded();
      if (generation.current === current) close();
    } catch (e) { if (generation.current === current) setError(e instanceof ApiError ? e.message : 'Не удалось добавить набор'); }
    finally { if (generation.current === current) setBusy(false); }
  }
  async function refreshConfirmed() {
    const current = ++generation.current;
    setBusy(true); setError(null);
    try { await onAdded(); if (generation.current === current) close(); }
    catch (e) { if (generation.current === current) setError(e instanceof ApiError ? e.message : 'Не удалось обновить библиотеку'); }
    finally { if (generation.current === current) setBusy(false); }
  }
  function backToSource() {
    generation.current++;
    ticket();
    setPreview(null);
    setBusy(false);
    setError(null);
  }
  const composition = preview ? [
    `Файлов: ${preview.source.manifest.fileCount}.`,
    ...([['Инструкции', preview.source.manifest.composition.instructions], ['Справочные', preview.source.manifest.composition.references], ['Скрипты', preview.source.manifest.composition.scripts], ['Hooks', preview.source.manifest.composition.hooks], ['MCP', preview.source.manifest.composition.mcp], ['Неизвестные', preview.source.manifest.composition.unknown]] as const)
      .filter(([, count]) => count > 0).map(([label, count]) => `${label}: ${count}.`),
  ].join(' ') : '';
  const sourcePaths = preview && 'originalPaths' in preview.source.manifest && Array.isArray(preview.source.manifest.originalPaths)
    ? preview.source.manifest.originalPaths : preview?.source.manifest.candidates ?? [];
  return <>
    <Button ref={trigger} type="button" variant="outline" onClick={show}>{target ? 'Заменить источник' : 'Добавить набор из источника'}</Button>
    {open && <><div aria-hidden="true" className="fixed inset-0 z-40 bg-black/40" /><div role="dialog" aria-modal="true" aria-label={target ? 'Заменить источник' : 'Добавить набор'} onKeyDown={(event) => {
      if (event.key === 'Escape') { event.preventDefault(); close(); }
      if (event.key === 'Tab') {
        const nodes = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), summary'));
        const firstNode = nodes[0], lastNode = nodes[nodes.length - 1];
        if (event.shiftKey && document.activeElement === firstNode) { event.preventDefault(); lastNode?.focus(); }
        else if (!event.shiftKey && document.activeElement === lastNode) { event.preventDefault(); firstNode?.focus(); }
      }
    }} className="fixed inset-x-2 top-[5vh] z-50 mx-auto max-h-[90vh] max-w-2xl overflow-y-auto rounded-md border bg-background p-4 shadow-xl space-y-3 sm:inset-x-4">
      <div className="flex items-center justify-between"><h3 className="font-medium">{target ? 'Заменить источник' : 'Добавить набор'}</h3><Button type="button" variant="outline" onClick={close}>Закрыть</Button></div>
      {!preview ? <>
        <p className="text-sm text-muted-foreground">Выберите набор, файл SKILL.md или ZIP либо вставьте публичную ссылку GitHub/GitLab.com.</p>
        <div className="flex flex-wrap gap-2">{items.map((item) => <Button key={item.id} type="button" variant="outline" disabled={busy} onClick={() => void run(() => api.imports.previewCatalogue(item.id, target))}>{item.name}</Button>)}</div>
        <label className="block text-sm" htmlFor="import-url">Ссылка на репозиторий, ветку или тег</label>
        <input ref={first} id="import-url" className="w-full rounded-md border p-2" value={url} onChange={(e) => setUrl(e.target.value)} maxLength={2048} placeholder="https://github.com/owner/repo" />
        <Button type="button" disabled={busy || !url.trim()} onClick={() => void run(() => api.imports.previewUrl(url.trim(), target))}>Просмотреть ссылку</Button>
        <label className="block text-sm" htmlFor="import-file">Файл SKILL.md или ZIP</label>
        <input id="import-file" type="file" accept=".md,.zip" disabled={busy} onChange={(e) => { const file = e.currentTarget.files?.[0]; e.currentTarget.value = ''; if (file) void run(() => api.imports.previewFile(file, target)); }} />
      </> : <>
        <label className="block text-sm font-medium" htmlFor="import-name">Название набора</label><input ref={nameInput} id="import-name" className="w-full rounded-md border p-2" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} disabled={Boolean(preview.confirmedHarnessId)} />
        <p className="text-sm">{composition}</p>
        <p className="text-sm">{preview.source.manifest.eligibility === 'passive' ? 'Можно выбрать для задачи как инструкции пользователя' : `Требуется подготовка: ${preview.source.manifest.reason}`}</p>
        {preview.confirmedHarnessId && <p role="status" className="text-sm">Источник уже сохранён{preview.confirmedSelection ? `: ${preview.confirmedSelection.displayName}; инструкция ${preview.confirmedSelection.selectedSourceEntries.join(', ') || 'не выбрана'}` : ''}. Обновите библиотеку или закройте просмотр.</p>}
        {preview.source.manifest.candidates.length > 1 && <><label className="block text-sm" htmlFor="import-entry">Файл инструкции</label><select id="import-entry" className="w-full rounded-md border p-2" value={entry} onChange={(e) => setEntry(e.target.value)}><option value="">Выберите файл</option>{preview.source.manifest.candidates.map((v) => <option key={v} value={v}>{v}</option>)}</select></>}
        <div className="flex gap-2">{preview.confirmedHarnessId ? <Button ref={confirmedButton} type="button" disabled={busy} onClick={() => void refreshConfirmed()}>Обновить библиотеку</Button> : <Button type="button" disabled={busy || !name.trim() || (preview.source.manifest.candidates.length > 1 && !entry)} onClick={() => void confirm()}>{preview.source.manifest.eligibility === 'passive' ? 'Добавить' : 'Сохранить для подготовки'}</Button>}<Button type="button" variant="outline" onClick={backToSource}>Назад</Button></div>
        <details className="text-sm text-muted-foreground"><summary className="cursor-pointer">Состав и версия</summary><div className="mt-2 space-y-1 break-all text-xs">
          <p>Источник: {preview.source.sourceRef}</p>
          {preview.source.resolvedCommit && <p>Закреплённый commit: {preview.source.resolvedCommit}</p>}
          <p>SHA-256 содержимого: {preview.source.contentDigest}</p>
          <p>Файлы: {sourcePaths.join(', ')}</p>
        </div></details>
      </>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div></>}
  </>;
}
