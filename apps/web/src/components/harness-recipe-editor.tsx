'use client';
import { useEffect, useRef, useState } from 'react';
import { api, ApiError } from '@/lib/api-client';
import type { HarnessRecipe, HarnessValidation } from '@/types/api';
import { Button } from '@/components/ui/button';

const validationLabel: Record<string, string> = { queued: 'в очереди', running: 'выполняется', succeeded: 'успешно', failed: 'ошибка', cancelled: 'отменена', timed_out: 'время вышло' };
const cleanupLabel: Record<string, string> = { not_needed: 'не требуется', pending: 'выполняется', confirmed: 'подтверждена', failed: 'ошибка', unknown: 'ожидает подтверждения' };
const unresolved = (job: HarnessValidation) => !['succeeded', 'failed', 'cancelled', 'timed_out'].includes(job.status)
  || ['pending', 'failed', 'unknown'].includes(job.cleanupState);

export function HarnessRecipeEditor({ harnessId, revisionId, name, recipe, runtimeId = 'claude', validationId, configured, unavailableReason, isDefault, onChanged }: {
  harnessId: string; revisionId: string; name: string; recipe: HarnessRecipe | null;
  runtimeId?: 'claude' | 'codex' | 'opencode' | 'hermes'; validationId?: string | null; configured: boolean; unavailableReason?: string | null; isDefault: boolean; onChanged(): Promise<void>;
}) {
  const [draft, setDraft] = useState<HarnessRecipe>(recipe ?? { schemaVersion: 1, steps: [''], cwd: '/workspace', timeoutMs: 300000 });
  const [dirty, setDirty] = useState(false);
  const [baseRevisionId, setBaseRevisionId] = useState(revisionId);
  const [baseName, setBaseName] = useState(name);
  const notified = useRef(new Set<string>());
  const [jobs, setJobs] = useState<Partial<Record<'claude' | 'codex' | 'opencode' | 'hermes', HarnessValidation | null>>>({});
  const targets = useRef<Partial<Record<'claude' | 'codex' | 'opencode' | 'hermes', string>>>({});
  const seen = useRef<Record<'claude' | 'codex' | 'opencode' | 'hermes', Set<string>>>({ claude: new Set(), codex: new Set(), opencode: new Set(), hermes: new Set() });
  const oldRecipeJobs = useRef(new Set<string>());
  const target = validationId && !seen.current[runtimeId].has(validationId) ? validationId : targets.current[runtimeId];
  const currentJob = jobs[runtimeId]?.id === target ? jobs[runtimeId] : null;
  const job = currentJob && (!oldRecipeJobs.current.has(currentJob.id) || unresolved(currentJob)) ? currentJob : null;
  const acceptJob = (runtime: 'claude' | 'codex' | 'opencode' | 'hermes', id: string, next: HarnessValidation) => {
    if (targets.current[runtime] === id && next.id === id) setJobs((previous) => ({ ...previous, [runtime]: next }));
  };
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (validationId && !seen.current[runtimeId].has(validationId)) {
      seen.current[runtimeId].add(validationId);
      targets.current[runtimeId] = validationId;
    }
  }, [runtimeId, validationId]);
  useEffect(() => {
    if (!dirty) {
      setDraft(recipe ?? { schemaVersion: 1, steps: [''], cwd: '/workspace', timeoutMs: 300000 });
      setBaseRevisionId(revisionId); setBaseName(name);
    }
  }, [revisionId, name]);
  useEffect(() => {
    if (!target) return;
    let live = true;
    let unknownPolls = 0;
    const poll = async () => {
      try {
        const next = await api.harnesses.validation(target);
        if (live) {
          if (targets.current[runtimeId] !== target) return;
          acceptJob(runtimeId, target, next);
          if (['succeeded', 'failed', 'cancelled', 'timed_out'].includes(next.status)) {
            const transition = `${target}:${next.status}:${next.cleanupState}`;
            if (!notified.current.has(transition)) { notified.current.add(transition); await onChanged(); }
            if (next.cleanupState === 'unknown') unknownPolls++;
            if (['confirmed', 'not_needed', 'failed'].includes(next.cleanupState) || unknownPolls >= 30) clearInterval(timer);
          }
        }
      }
      catch (e) { if (live && targets.current[runtimeId] === target) setError(e instanceof ApiError ? e.message : 'Не удалось получить статус проверки'); }
    };
    void poll(); const timer = setInterval(() => void poll(), 2000);
    return () => { live = false; clearInterval(timer); };
  }, [target, runtimeId]);
  async function save() {
    setBusy(true); setError(null);
    try {
      const steps = draft.steps.filter((step) => step.length > 0);
      await api.harnesses.saveRecipe(harnessId, baseRevisionId, baseName, steps.length ? { ...draft, steps } : null);
      for (const id of Object.values(targets.current)) if (id) oldRecipeJobs.current.add(id);
      setDraft({ ...draft, steps: steps.length ? steps : [''] }); setDirty(false); await onChanged();
    } catch (e) { setError(e instanceof ApiError ? e.message : 'Не удалось сохранить команды'); }
    finally { setBusy(false); }
  }
  async function validate(kind: 'syntax' | 'preparation') {
    setBusy(true); setError(null);
    try { const next = await api.harnesses.validate(harnessId, baseRevisionId, kind, runtimeId);
      targets.current[runtimeId] = next.id; seen.current[runtimeId].add(next.id);
      setJobs((previous) => ({ ...previous, [runtimeId]: next })); await onChanged(); }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Не удалось начать проверку'); }
    finally { setBusy(false); }
  }
  const active = job && !['succeeded', 'failed', 'cancelled', 'timed_out'].includes(job.status);
  return <details className="w-full rounded-md border p-3 text-sm"><summary className="cursor-pointer font-medium">Дополнительно · команды запуска · {runtimeId === 'codex' ? 'Codex' : runtimeId === 'opencode' ? 'OpenCode' : runtimeId === 'hermes' ? 'Hermes' : 'Claude'}</summary>
    <div className="mt-3 space-y-3">
      {draft.steps.map((step, index) => <div key={index}><label className="block" htmlFor={`${harnessId}-step-${index}`}>Команда {index + 1}</label>
        <textarea id={`${harnessId}-step-${index}`} className="w-full rounded-md border p-2 font-mono text-xs" rows={3} maxLength={16384} value={step} onChange={(e) => { setDirty(true); setDraft({ ...draft, steps: draft.steps.map((item, at) => at === index ? e.target.value : item) }); }} />
        {draft.steps.length > 1 && <Button type="button" variant="outline" onClick={() => { setDirty(true); setDraft({ ...draft, steps: draft.steps.filter((_, at) => at !== index) }); }}>Убрать команду</Button>}</div>)}
      {draft.steps.length < 20 && <Button type="button" variant="outline" onClick={() => { setDirty(true); setDraft({ ...draft, steps: [...draft.steps, ''] }); }}>Добавить команду</Button>}
      <label className="block">Рабочая папка <input className="w-full rounded-md border p-2" value={draft.cwd} onChange={(e) => { setDirty(true); setDraft({ ...draft, cwd: e.target.value }); }} /></label>
      <label className="block">Лимит, секунд <input type="number" min={1} max={900} className="w-28 rounded-md border p-2" value={draft.timeoutMs / 1000} onChange={(e) => { setDirty(true); setDraft({ ...draft, timeoutMs: Number(e.target.value) * 1000 }); }} /></label>
      <div className="flex flex-wrap gap-2"><Button type="button" disabled={busy || isDefault} onClick={() => void save()}>Сохранить команды</Button>
        {recipe && <Button type="button" variant="outline" disabled={busy || dirty || !configured || baseRevisionId !== revisionId} onClick={() => void validate('syntax')}>Проверить синтаксис</Button>}
        {recipe && <Button type="button" variant="outline" disabled={busy || dirty || !configured || baseRevisionId !== revisionId} onClick={() => void validate('preparation')}>Проверить в новой среде</Button>}
        {job?.cleanupState === 'failed' && <Button type="button" variant="outline" onClick={() => void api.harnesses.retryValidationCleanup(job.id).then(async (next) => { acceptJob(runtimeId, job.id, next); await onChanged(); }).catch(() => setError('Не удалось повторить очистку'))}>Повторить очистку</Button>}
        {job?.cleanupState === 'unknown' && <Button type="button" variant="outline" onClick={() => void api.harnesses.validation(job.id).then(async (next) => { acceptJob(runtimeId, job.id, next); await onChanged(); }).catch(() => setError('Не удалось обновить статус'))}>Обновить статус</Button>}
        {active && <Button type="button" variant="outline" onClick={() => void api.harnesses.cancelValidation(job.id).then((next) => acceptJob(runtimeId, job.id, next)).catch(() => setError('Не удалось отменить проверку'))}>Отменить</Button>}</div>
      {isDefault && <p className="text-muted-foreground">Перед изменением команд выберите другой набор по умолчанию.</p>}
      {dirty && <p className="text-muted-foreground">Сохраните команды перед проверкой. Черновик останется здесь при обновлении списка.</p>}
      {!configured && <p className="text-muted-foreground">Проверка в среде недоступна: {unavailableReason ?? 'операторский runtime asset не настроен'}.</p>}
      {job && <div role="status">{job.kind === 'syntax' ? 'Синтаксис' : 'Проверка в новой среде'}: {validationLabel[job.status] ?? job.status}; шаг {job.currentStep}; очистка: {cleanupLabel[job.cleanupState] ?? job.cleanupState}.
        {job.kind === 'syntax' && job.status === 'succeeded' && <span> Синтаксис верный; для запуска нужна проверка в новой среде.</span>}
        {job.cleanupState !== 'confirmed' && job.cleanupState !== 'not_needed' && <span> Следующая проверка ждёт завершения очистки.</span>}
        <details><summary className="cursor-pointer">Технические подробности</summary><pre className="max-h-48 overflow-auto whitespace-pre-wrap">{job.log?.join('\n')}{job.logTruncated ? '\nВывод обрезан' : ''}</pre></details></div>}
      {error && <p role="alert" className="text-destructive">{error}</p>}
    </div>
  </details>;
}
