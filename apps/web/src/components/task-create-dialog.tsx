'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowUp, KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { api, ApiError } from '@/lib/api-client';
import { useTaskStore } from '@/stores/task-store';
import type { TaskTemplate } from '@/types/api';
import { TEMPLATE_LABELS } from '@/types/api';
import { harnessEligibleForRuntime, type HarnessList, type ExecutionSelection } from '@/types/api';
import type { PersonalRuntimeState } from '@/types/api';
import { TaskExecutionPicker } from './task-execution-picker';

const TEMPLATES: Array<{ value: TaskTemplate; label: string }> = [
  { value: 'research', label: TEMPLATE_LABELS.research },
  { value: 'code', label: TEMPLATE_LABELS.code },
  { value: 'browse', label: TEMPLATE_LABELS.browse },
  { value: 'webapp', label: TEMPLATE_LABELS.webapp },
  { value: 'document', label: TEMPLATE_LABELS.document },
];

export function TaskCreateDialog() {
  const router = useRouter();
  const { createTask } = useTaskStore();
  const [text, setText] = useState('');
  const [template, setTemplate] = useState<TaskTemplate | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [library, setLibrary] = useState<HarnessList | null>(null);
  const [selection, setSelection] = useState<ExecutionSelection | undefined>();
  const [libraryError, setLibraryError] = useState<string | null>(null);
  const [needsReselection, setNeedsReselection] = useState(false);
  const [personal, setPersonal] = useState<PersonalRuntimeState | null>(null);
  const [personalStates, setPersonalStates] = useState<PersonalRuntimeState[]>([]);
  const [personalError, setPersonalError] = useState<string | null>(null);
  const personalRequest = useRef(0);
  const targetRuntime = useRef<'claude' | 'codex' | 'opencode' | 'hermes'>('claude');
  targetRuntime.current = selection?.runtimeId ?? library?.preference.runtimeId ?? 'claude';

  const refreshPersonal = useCallback(async () => {
    const request = ++personalRequest.current;
    try {
      const result = await api.personalRuntime.list();
      if (request !== personalRequest.current) return undefined;
      setPersonalStates(result.runtimes);
      const runtime = result.runtimes.find((item) => item.runtimeId === targetRuntime.current) ?? null;
      setPersonal(runtime);
      setPersonalError(null);
      return runtime;
    } catch {
      if (request !== personalRequest.current) return undefined;
      setPersonal(null);
      setPersonalStates([]);
      setPersonalError('Не удалось загрузить личную проверку среды.');
      return null;
    }
  }, []);
  useEffect(() => {
    setPersonal(personalStates.find((item) => item.runtimeId === targetRuntime.current) ?? null);
  }, [selection?.runtimeId, library?.preference.runtimeId, personalStates]);

  const refreshLibrary = useCallback(async () => {
    try {
      const result = await api.harnesses.list();
      setLibrary(result); setLibraryError(null);
    } catch (err) {
      setLibrary(null);
      setLibraryError(err instanceof ApiError ? err.message : 'Не удалось загрузить настройки среды.');
    }
  }, []);

  useEffect(() => {
    let active = true;
    api.settings.fm().then((settings) => {
      if (active) setConfigured(settings.configured);
    }).catch(() => {
      if (active) setError('Не удалось проверить настройки модели. Повторите попытку.');
    });
    void refreshLibrary();
    void refreshPersonal();
    const visible = () => { if (document.visibilityState === 'visible') void refreshPersonal(); };
    document.addEventListener('visibilitychange', visible);
    return () => { active = false; personalRequest.current++; document.removeEventListener('visibilitychange', visible); };
  }, [refreshLibrary, refreshPersonal]);

  useEffect(() => {
    if (!library) return;
    const params = new URL(window.location.href).searchParams;
    const requested = params.get('harnessRevisionId');
    if (!requested) return;
    const runtimeId = params.get('runtimeId');
    const chosen = (runtimeId === 'claude' || runtimeId === 'codex' || runtimeId === 'opencode' || runtimeId === 'hermes') && library.harnesses.find((h) => h.currentRevision.id === requested && harnessEligibleForRuntime(h, runtimeId));
    if (chosen) setSelection({ runtimeId, harnessRevisionId: chosen.currentRevision.id, preferenceVersion: library.preference.version });
    else { setNeedsReselection(true); setError('Выбранные инструкции недоступны. Выберите актуальный набор.'); }
    const next = new URL(window.location.href); next.searchParams.delete('harnessRevisionId'); next.searchParams.delete('runtimeId');
    window.history.replaceState(window.history.state, '', next.pathname + next.search + next.hash);
  }, [library]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    personalRequest.current++; // A submit read supersedes any earlier visibility or initial load.
    setError(null);
    setIsSubmitting(true);
    try {
      const settings = await api.settings.fm();
      setConfigured(settings.configured);
      if (!settings.configured) {
        setError('Сначала добавьте ключ Cloud.ru Foundation Models в личном кабинете.');
        return;
      }
      if (!library) { setError('Настройки среды ещё не загружены.'); return; }
      const runtime = await refreshPersonal();
      if (runtime === undefined) { setError('Состояние личной среды изменилось. Повторите запуск.'); return; }
      if (!runtime?.ready) { setError('Проверьте выбранную личную среду в настройках.'); return; }
      const taskId = await createTask(text.trim(), template, selection ?? undefined);
      setText('');
      setTemplate(null);
      setSelection(undefined);
      router.push(`/tasks/${taskId}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && err.code === 'SELECTION_STALE') {
        setSelection(undefined);
        setNeedsReselection(true);
        await refreshLibrary();
        setError('Выбор среды устарел. Проверьте обновлённую библиотеку и выберите инструкции заново.');
      } else setError(err instanceof ApiError ? err.message : 'Не удалось создать задачу. Повторите попытку.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form id="compose" onSubmit={handleSubmit} className="workspace-panel scroll-mt-20 p-4 sm:p-5">
      <Label htmlFor="task-text" className="mb-3 block text-sm font-medium">Что нужно сделать?</Label>
      <Textarea id="task-text" placeholder="Например: изучи рынок и подготовь краткий отчёт..." value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={10000} required className="resize-y border-0 px-0 shadow-none focus-visible:ring-0" />
      {configured === false && <div className="mt-3 flex items-start gap-2 rounded-lg bg-[#E8F8F0] p-3 text-sm"><KeyRound className="mt-0.5 h-4 w-4 shrink-0" /><span>Для запуска нужен ключ Cloud.ru Foundation Models. <Link href="/settings" className="font-semibold underline">Открыть настройки</Link></span></div>}
      <div className="mt-4"><TaskExecutionPicker library={library} personalReady={Boolean(personal?.ready)} readyRuntimeIds={personalStates.filter((item) => item.ready && (item.runtimeId === 'claude' || item.runtimeId === 'codex' || item.runtimeId === 'opencode' || item.runtimeId === 'hermes')).map((item) => item.runtimeId as 'claude' | 'codex' | 'opencode' | 'hermes')} value={selection} onChange={(next) => { setSelection(next); setNeedsReselection(false); setError(null); }} /></div>
      {personal?.ready && <p className="mt-2 text-xs text-muted-foreground">Веб-доступ: {personal.web?.available ? 'доступен для обычной задачи Claude' : personal.web?.reason ?? 'состояние неизвестно; задача выполняется без веб-инструментов'}</p>}
      {libraryError && <div role="alert" className="mt-2 text-sm text-destructive">{libraryError} <Button type="button" variant="outline" onClick={() => void refreshLibrary()}>Повторить загрузку среды</Button></div>}
      {personalError && <div role="alert" className="mt-2 text-sm text-destructive">{personalError} <Button type="button" variant="outline" onClick={() => void refreshPersonal()}>Повторить загрузку проверки</Button></div>}
      {needsReselection && library && <div className="mt-2 text-sm">Выберите актуальные инструкции или <Button type="button" variant="outline" onClick={() => { setSelection(undefined); setNeedsReselection(false); setError(null); }}>Использовать актуальный выбор по умолчанию</Button></div>}
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Тип задачи">
          {TEMPLATES.map((item) => <button key={item.value} type="button" aria-pressed={template === item.value} onClick={() => setTemplate(template === item.value ? null : item.value)} className={`rounded-[6px] border px-2.5 py-1.5 text-xs transition-colors ${template === item.value ? 'border-primary bg-[#E8F8F0]' : 'border-border bg-white hover:bg-[#F5F5F5]'}`}>{item.label}</button>)}
        </div>
        <Button type="submit" disabled={isSubmitting || !text.trim() || !library || needsReselection || !personal?.ready} className="gap-2">{isSubmitting ? 'Создание...' : 'Запустить'}<ArrowUp className="h-4 w-4" /></Button>
      </div>
    </form>
  );
}
