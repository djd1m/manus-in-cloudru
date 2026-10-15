'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ApiError } from '@/lib/api-client';
import type { PersonalRuntimeState } from '@/types/api';
import { Button } from '@/components/ui/button';

const checkLabel: Record<string, string> = { pending: 'выполняется', succeeded: 'успешна', failed: 'не прошла', cancelled: 'отменена' };
const cleanupLabel: Record<string, string> = { not_needed: 'не требуется', pending: 'выполняется', confirmed: 'подтверждена', failed: 'ошибка', unknown: 'ожидает подтверждения' };

export function PersonalRuntimePanel({ onChanged, onStateChange, refreshToken, runtimeId = 'claude' }: {
  onChanged?: () => void | Promise<void>;
  onStateChange?: (state: PersonalRuntimeState | null) => void;
  refreshToken?: number | string; runtimeId?: 'claude' | 'codex' | 'opencode' | 'hermes';
}) {
  const label = runtimeId === 'codex' ? 'Codex' : runtimeId === 'opencode' ? 'OpenCode' : runtimeId === 'hermes' ? 'Hermes' : 'Claude';
  const [state, setState] = useState<PersonalRuntimeState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);
  const reload = useCallback(async () => {
    const id = ++requestId.current;
    try {
      const list = await api.personalRuntime.list();
      if (id !== requestId.current) return;
      const next = list.runtimes.find((item) => item.runtimeId === runtimeId) ?? null;
      setState(next);
      onStateChange?.(next);
      setError(null);
    } catch {
      if (id !== requestId.current) return;
      setState(null); onStateChange?.(null);
      setError('Не удалось загрузить личную проверку среды');
    }
  }, [onStateChange, runtimeId]);
  useEffect(() => {
    requestId.current++;
    setState(null); onStateChange?.(null);
    void reload();
    return () => { requestId.current++; };
  }, [reload, onStateChange, refreshToken]);
  useEffect(() => {
    if (!state?.latestCheck || !['pending'].includes(state.latestCheck.status)) return;
    const timer = setInterval(() => { void reload(); }, 2500);
    return () => clearInterval(timer);
  }, [state?.latestCheck?.id, state?.latestCheck?.status, reload]);
  const action = async (run: () => Promise<unknown>) => {
    setBusy(true); setError(null);
    requestId.current++; setState(null); onStateChange?.(null);
    try { await run(); await reload(); await onChanged?.(); }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Не удалось выполнить действие'); }
    finally { setBusy(false); }
  };
  return <div className="rounded-md border p-3 text-sm" aria-label={`Личная среда ${label}`}>
    <div className="font-medium">Личная среда {label}</div>
    {!state ? <><p>{error ? 'Состояние проверки недоступно' : 'Загрузка состояния…'}</p>
      <Button type="button" variant="outline" disabled={busy} onClick={() => void reload()}>Повторить загрузку проверки</Button></> : <>
      <p role="status">{state.ready ? 'Проверена и доступна для задач' : state.reason ?? 'Нужна личная проверка'}
        {state.latestCheck?.checkedAt ? ` · ${new Date(state.latestCheck.checkedAt).toLocaleString('ru-RU')}` : ''}</p>
      {state.latestCheck && <p>Проверка: {checkLabel[state.latestCheck.status] ?? 'неизвестное состояние'}; очистка: {cleanupLabel[state.latestCheck.cleanupState] ?? 'неизвестное состояние'}
        {state.latestCheck.reason ? ` · ${state.latestCheck.reason}` : ''}</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        <Button type="button" variant="outline" disabled={busy} onClick={() => void action(() => runtimeId === 'claude' ? api.personalRuntime.setEnabled(!state.enabled, state.settingsVersion!) : api.personalRuntime.setEnabled(!state.enabled, state.settingsVersion!, runtimeId))}>
          {state.enabled ? 'Отключить' : 'Включить'}</Button>
        <Button type="button" disabled={busy || !state.enabled || !state.available || state.latestCheck?.status === 'pending'}
          onClick={() => void action(() => runtimeId === 'claude' ? api.personalRuntime.check(state.settingsVersion!) : api.personalRuntime.check(state.settingsVersion!, runtimeId))}>{`Проверить ${label}`}</Button>
        {state.latestCheck?.cancellable && <Button type="button" variant="outline" disabled={busy}
          onClick={() => void action(() => api.personalRuntime.cancel(state.latestCheck!.id))}>Отменить проверку</Button>}
        {state.latestCheck?.cleanupState === 'failed' && <Button type="button" variant="outline" disabled={busy}
          onClick={() => void action(() => api.personalRuntime.cleanup(state.latestCheck!.id))}>Повторить очистку</Button>}
        <Button type="button" variant="outline" disabled={busy} onClick={() => void action(reload)}>Обновить</Button>
      </div>
    </>}
    {error && <p role="alert" className="mt-2 text-destructive">{error}</p>}
  </div>;
}
