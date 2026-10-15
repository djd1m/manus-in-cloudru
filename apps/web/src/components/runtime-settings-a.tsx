'use client';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { api, ApiError } from '@/lib/api-client';
import { harnessEligibleForRuntime, type HarnessList, type RuntimeList, type PersonalRuntimeState } from '@/types/api';
import { Button } from '@/components/ui/button';
import { HarnessRecipeEditor } from '@/components/harness-recipe-editor';
import { HarnessImportDialog } from '@/components/harness-import-dialog';
import { PersonalRuntimePanel } from '@/components/personal-runtime-panel';
import Link from 'next/link';

export function RuntimeSettingsA({ fmRevision = 0 }: { fmRevision?: number } = {}) {
  const [runtimeId, setRuntimeId] = useState<'claude' | 'codex' | 'opencode' | 'hermes'>('claude');
  const [library, setLibrary] = useState<HarnessList | null>(null);
  const [runtimes, setRuntimes] = useState<RuntimeList['runtimes'] | null>(null);
  const [personal, setPersonal] = useState<PersonalRuntimeState | null>(null);
  const [codexPersonal, setCodexPersonal] = useState<PersonalRuntimeState | null>(null);
  const [opencodePersonal, setOpenCodePersonal] = useState<PersonalRuntimeState | null>(null);
  const [hermesPersonal, setHermesPersonal] = useState<PersonalRuntimeState | null>(null);
  const [personalRefresh, setPersonalRefresh] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [instructions, setInstructions] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingRevisionId, setEditingRevisionId] = useState<string | null>(null);
  const [editingOriginalName, setEditingOriginalName] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const loadGeneration = useRef(0);
  const load = useCallback(async () => {
    const generation = ++loadGeneration.current;
    const [harnesses, runtimeList] = await Promise.allSettled([api.harnesses.list(), api.runtimes.list()]);
    if (generation !== loadGeneration.current) return;
    if (harnesses.status === 'fulfilled') setLibrary(harnesses.value);
    if (runtimeList.status === 'fulfilled') setRuntimes(runtimeList.value.runtimes);
    else setRuntimes(null);
    setLoadError(harnesses.status === 'rejected' || runtimeList.status === 'rejected'
      ? 'Не удалось загрузить все настройки среды. Повторите загрузку.' : null);
  }, []);
  useEffect(() => { void load(); }, [load]);
  async function save(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError(null);
    try {
      if (editingId) {
        if (!editingRevisionId || !editingOriginalName || conflict) return;
        await api.harnesses.edit(editingId, { name, instructions, expectedRevisionId: editingRevisionId, expectedName: editingOriginalName });
      } else await api.harnesses.create(name, instructions);
      setName(''); setInstructions(''); setEditingId(null); setEditingRevisionId(null); setEditingOriginalName(null); setConflict(false); await load();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setConflict(true);
        setError('Инструкции изменились в другой вкладке. Черновик сохранён здесь; загрузите актуальную версию перед повторным сохранением.');
      } else setError(err instanceof ApiError ? err.message : 'Не удалось сохранить');
    }
    finally { setBusy(false); }
  }
  async function refreshDraft() {
    if (!editingId) return;
    try {
      const fresh = await api.harnesses.list();
      setLibrary(fresh);
      const current = fresh.harnesses.find((h) => h.id === editingId);
      if (!current) { setError('Инструкции удалены в другой вкладке.'); return; }
      setName(current.name); setInstructions(current.currentRevision.instructions);
      setEditingRevisionId(current.currentRevision.id); setEditingOriginalName(current.name); setConflict(false); setError(null);
    } catch (err) { setError(err instanceof ApiError ? err.message : 'Не удалось загрузить актуальную версию'); }
  }
  async function changeDefault(id: string | null, chosenRuntime: 'claude' | 'codex' | 'opencode' | 'hermes' = runtimeId, makeGlobal = false) {
    if (!library) return;
    try { await api.harnesses.setDefault(id, library.preference.version, chosenRuntime, makeGlobal); await load(); setPersonalRefresh((value) => value + 1); }
    catch (e) { await load(); setError(e instanceof ApiError ? e.message : 'Не удалось изменить выбор'); }
  }
  async function remove(id: string, revisionId: string, expectedName: string) {
    try { await api.harnesses.remove(id, revisionId, expectedName); await load(); }
    catch (e) { await load(); setError(e instanceof ApiError ? e.message : 'Не удалось удалить'); }
  }
  const selectedPersonal = runtimeId === 'claude' ? personal : runtimeId === 'codex' ? codexPersonal : runtimeId === 'hermes' ? hermesPersonal : opencodePersonal;
  const selectedDefaultId = selectedPersonal?.defaultHarnessId ?? (library?.preference.runtimeId === runtimeId ? library.preference.harnessId : null);
  const configured = runtimeId === 'claude' ? Boolean(library?.preparationConfigured) : runtimes?.find((item) => item.id === runtimeId)?.status === 'available';
  return <section className="workspace-panel space-y-5 p-5 sm:p-6" aria-labelledby="runtime-title">
    <div><h2 id="runtime-title" className="text-base font-semibold">Среда выполнения и инструкции</h2><p className="text-sm text-muted-foreground">Выберите проверенную среду и набор инструкций.</p></div>
    <label className="block text-sm font-medium">Настраиваемая среда <select aria-label="Настраиваемая среда" className="ml-2 rounded-md border p-2" value={runtimeId} onChange={(event) => setRuntimeId(event.target.value as 'claude' | 'codex' | 'opencode' | 'hermes')}><option value="claude">Claude</option><option value="codex">Codex</option><option value="opencode">OpenCode</option><option value="hermes">Hermes</option></select></label>
    <div className="rounded-md border p-3 text-sm">{runtimeId === 'codex' ? 'Codex' : runtimeId === 'opencode' ? 'OpenCode' : runtimeId === 'hermes' ? 'Hermes' : 'Claude'} · {runtimes === null ? 'статус неизвестен' : runtimes.find((r) => r.id === runtimeId)?.status === 'unavailable' ? runtimes.find((r) => r.id === runtimeId)?.reason ?? 'сервер E2B не настроен' : runtimes.find((r) => r.id === runtimeId)?.status === 'demo' ? 'только демо' : runtimes.find((r) => r.id === runtimeId)?.status === 'available' ? 'наборы инструкций' : 'статус неизвестен'}<br /><span className="text-muted-foreground">Выберите сохранённый набор для задачи или добавьте источник.</span><br />Веб-доступ: {selectedPersonal?.web?.available ? 'доступен' : selectedPersonal?.web?.reason ?? 'состояние неизвестно'}</div>
    <PersonalRuntimePanel key={runtimeId} runtimeId={runtimeId} onChanged={load} onStateChange={runtimeId === 'claude' ? setPersonal : runtimeId === 'codex' ? setCodexPersonal : runtimeId === 'hermes' ? setHermesPersonal : setOpenCodePersonal} refreshToken={`${fmRevision}:${personalRefresh}`} />
    {selectedPersonal?.ready && selectedDefaultId && library?.preference.runtimeId !== runtimeId &&
      <Button type="button" variant="outline" onClick={() => void changeDefault(null, runtimeId, true)}>Сделать {runtimeId === 'codex' ? 'Codex' : runtimeId === 'opencode' ? 'OpenCode' : runtimeId === 'hermes' ? 'Hermes' : 'Claude'} общей средой</Button>}
    <HarnessImportDialog onAdded={load} />
    {loadError && <div role="alert" className="text-sm text-destructive">{loadError} <Button type="button" variant="outline" onClick={() => void load()}>Повторить загрузку настроек среды</Button></div>}
    <div className="grid gap-2 sm:grid-cols-3">{runtimes?.filter((r) => r.id !== 'claude' && r.id !== 'codex' && r.id !== 'opencode' && r.id !== 'hermes').map((runtime) =>
      <div key={runtime.id} className="rounded-md border bg-muted/30 p-3 text-sm"><strong>{runtime.label}</strong><p className="text-muted-foreground">{runtime.reason ?? 'Ожидает проверки совместимости с моделью.'}</p></div>
    )}</div>
    {library?.harnesses.map((h) => <div key={h.id} role="group" aria-label={`Набор ${h.name}`} className="flex flex-wrap items-center gap-2 rounded-md border p-3 text-sm">
      <div className="min-w-0 flex-1"><strong>{h.name}</strong>{h.id === selectedDefaultId && <span className="ml-2 text-[#146C43]">По умолчанию</span>}<p className="whitespace-pre-wrap text-muted-foreground">{h.currentRevision.instructions || 'Без дополнительных инструкций'}</p>{h.currentRevision.source && <p className="text-muted-foreground">{h.currentRevision.source.sourceRef} · {h.currentRevision.source.manifest.eligibility === 'passive' ? 'Доступен для задачи' : `Требуется подготовка: ${h.currentRevision.source.manifest.reason}`}</p>}</div>
      {h.id !== selectedDefaultId && <Button type="button" variant="outline" disabled={!selectedPersonal?.ready || !harnessEligibleForRuntime(h, runtimeId)} onClick={() => void changeDefault(h.id, runtimeId, false)}>По умолчанию</Button>}
      {selectedPersonal?.ready && harnessEligibleForRuntime(h, runtimeId) && <Link className="rounded-md border px-3 py-2" href={`/tasks?runtimeId=${runtimeId}&harnessRevisionId=${encodeURIComponent(h.currentRevision.id)}`}>Использовать в задаче · {runtimeId === 'codex' ? 'Codex' : runtimeId === 'opencode' ? 'OpenCode' : runtimeId === 'hermes' ? 'Hermes' : 'Claude'}</Link>}
      <HarnessImportDialog onAdded={load} target={{ targetHarnessId: h.id, expectedRevisionId: h.currentRevision.id, expectedName: h.name }} /><Button type="button" variant="outline" onClick={() => { setEditingId(h.id); setEditingRevisionId(h.currentRevision.id); setEditingOriginalName(h.name); setConflict(false); setError(null); setName(h.name); setInstructions(h.currentRevision.instructions); }}>Изменить</Button>
      {h.id !== library.preference.harnessId && h.id !== personal?.defaultHarnessId && h.id !== codexPersonal?.defaultHarnessId && h.id !== opencodePersonal?.defaultHarnessId && h.id !== hermesPersonal?.defaultHarnessId && <Button type="button" variant="outline" onClick={() => void remove(h.id, h.currentRevision.id, h.name)}>Удалить</Button>}
      <HarnessRecipeEditor harnessId={h.id} revisionId={h.currentRevision.id} name={h.name} recipe={h.currentRevision.recipe ?? null} runtimeId={runtimeId} validationId={runtimeId === 'claude' ? h.preparation?.validation?.id : runtimeId === 'codex' ? h.codexPreparation?.validation?.id : runtimeId === 'hermes' ? h.hermesPreparation?.validation?.id : h.opencodePreparation?.validation?.id} configured={Boolean(configured)} unavailableReason={library.preparationReason} isDefault={h.id === library.preference.harnessId || h.id === personal?.defaultHarnessId || h.id === codexPersonal?.defaultHarnessId || h.id === opencodePersonal?.defaultHarnessId || h.id === hermesPersonal?.defaultHarnessId} onChanged={load} />
    </div>)}
    <form onSubmit={(e) => void save(e)} className="space-y-3">
      <h3 className="font-medium">{editingId ? 'Редактировать инструкции' : 'Добавить инструкции'}</h3>
      <label htmlFor="harness-name" className="block text-sm">Название</label><input id="harness-name" className="w-full rounded-md border p-2" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required />
      <label htmlFor="harness-instructions" className="block text-sm">Текст инструкций</label><textarea id="harness-instructions" className="w-full rounded-md border p-2" rows={5} value={instructions} onChange={(e) => setInstructions(e.target.value)} maxLength={20000} />
      <div className="flex gap-2"><Button type="submit" disabled={busy || conflict}>{editingId ? 'Сохранить изменения' : 'Добавить'}</Button>{editingId && <Button type="button" variant="outline" onClick={() => { setEditingId(null); setEditingRevisionId(null); setEditingOriginalName(null); setConflict(false); setError(null); setName(''); setInstructions(''); }}>Отмена</Button>}</div>
      {conflict && <Button type="button" variant="outline" onClick={() => void refreshDraft()}>Загрузить актуальную версию и заменить черновик</Button>}
    </form>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
  </section>;
}
