'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { KeyRound, ShieldCheck, Trash2 } from 'lucide-react';
import { api, ApiError } from '@/lib/api-client';
import type { FmSettings } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useAuthStore } from '@/stores/auth-store';
import { RuntimeSettingsA } from '@/components/runtime-settings-a';

export default function SettingsPage() {
  const user = useAuthStore((state) => state.user);
  const [settings, setSettings] = useState<FmSettings | null>(null);
  const [model, setModel] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [fmRevision, setFmRevision] = useState(0);
  const loadGeneration = useRef(0);
  const modelVersion = useRef(0);
  const keyVersion = useRef(0);
  const savingRef = useRef(false);

  const load = useCallback(async () => {
    const generation = ++loadGeneration.current;
    const initialModelVersion = modelVersion.current;
    setLoading(true);
    setError(null);
    try {
      const result = await api.settings.fm();
      if (generation !== loadGeneration.current) return;
      setSettings(result);
      if (initialModelVersion === modelVersion.current) setModel(result.model);
    } catch (err) {
      if (generation === loadGeneration.current) setError(err instanceof ApiError ? err.message : 'Не удалось загрузить настройки.');
    } finally {
      if (generation === loadGeneration.current) setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); return () => { loadGeneration.current++; }; }, [load]);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (savingRef.current) return;
    savingRef.current = true;
    loadGeneration.current++;
    const submittedModelVersion = modelVersion.current;
    const submittedKeyVersion = keyVersion.current;
    setError(null);
    setNotice(null);
    setSaving(true);
    try {
      const result = await api.settings.saveFm({ model: model.trim(), ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}) });
      setSettings(result);
      setFmRevision((version) => version + 1);
      if (submittedModelVersion === modelVersion.current) setModel(result.model);
      if (submittedKeyVersion === keyVersion.current) setApiKey('');
      setNotice('Настройки сохранены.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Не удалось сохранить настройки.');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  async function remove() {
    if (savingRef.current) return;
    savingRef.current = true;
    loadGeneration.current++;
    const submittedModelVersion = modelVersion.current;
    const submittedKeyVersion = keyVersion.current;
    setError(null);
    setNotice(null);
    setSaving(true);
    try {
      const result = await api.settings.deleteFm();
      setSettings(result);
      setFmRevision((version) => version + 1);
      if (submittedModelVersion === modelVersion.current) setModel(result.model);
      if (submittedKeyVersion === keyVersion.current) setApiKey('');
      setNotice('Ключ удалён. Для новых задач нужно добавить ключ.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Не удалось удалить ключ.');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-7">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Личный кабинет</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Настройки</h1>
        <p className="mt-2 text-muted-foreground">Управляйте доступом к Cloud.ru Foundation Models для своих задач.</p>
      </div>

      <section className="workspace-panel p-5 sm:p-6" aria-labelledby="profile-title">
        <h2 id="profile-title" className="text-base font-semibold">Профиль</h2>
        <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <div><p className="text-muted-foreground">Имя</p><p className="mt-1 font-medium">{user?.name}</p></div>
          <div><p className="text-muted-foreground">Email</p><p className="mt-1 break-all font-medium">{user?.email}</p></div>
        </div>
      </section>

      <section className="workspace-panel p-5 sm:p-6" aria-labelledby="fm-title">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h2 id="fm-title" className="text-base font-semibold">Foundation Models</h2><p className="mt-1 text-sm text-muted-foreground">Модель и личный API-ключ Cloud.ru.</p></div>
          {settings && <span className={`rounded-full px-3 py-1 text-xs font-medium ${settings.configured ? 'bg-[#E8F8F0] text-[#146C43]' : 'bg-[#F5F5F5] text-[#4E4E4E]'}`}>
            {settings.configured ? 'Ключ сохранён' : 'Ключ не задан'}
          </span>}
        </div>

        {loading ? <div className="mt-6 space-y-4"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /></div> : settings ? (
          <form onSubmit={save} className="mt-6 space-y-5">
            <div className="space-y-2"><Label htmlFor="fm-model">ID модели</Label><Input id="fm-model" value={model} onChange={(event) => { modelVersion.current++; setModel(event.target.value); }} disabled={saving} placeholder="model-id" required maxLength={128} pattern="[A-Za-z0-9][A-Za-z0-9._/-]*" autoComplete="off" /><p className="text-xs text-muted-foreground">Укажите ID модели, доступной в вашем аккаунте Cloud.ru.</p></div>
            <div className="space-y-2"><Label htmlFor="fm-api-key">API-ключ</Label><Input id="fm-api-key" type="password" value={apiKey} onChange={(event) => { keyVersion.current++; setApiKey(event.target.value); }} disabled={saving} placeholder={settings.configured ? 'Ключ сохранён — оставьте пустым, чтобы сохранить его' : 'Введите API-ключ'} autoComplete="new-password" /><p className="text-xs text-muted-foreground">{settings.configured ? 'Оставьте поле пустым для изменения только модели.' : 'Ключ нужен для запуска задач.'} После сохранения значение не показывается.</p></div>
            {settings.updatedAt && <p className="flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="h-4 w-4" /> Обновлено {new Date(settings.updatedAt).toLocaleString('ru-RU')}</p>}
            <div className="flex flex-wrap items-center gap-3 border-t border-border pt-5">
              <Button type="submit" disabled={saving || !model.trim()}>{saving ? 'Сохранение...' : 'Сохранить настройки'}</Button>
              {settings.configured && <AlertDialog>
                <AlertDialogTrigger asChild><Button type="button" variant="outline" disabled={saving} className="gap-2 text-destructive"><Trash2 className="h-4 w-4" /> Удалить ключ</Button></AlertDialogTrigger>
                <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Удалить API-ключ?</AlertDialogTitle><AlertDialogDescription>Новые задачи не запустятся, пока вы не добавите ключ снова.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Отмена</AlertDialogCancel><AlertDialogAction onClick={() => void remove()} className="bg-destructive text-white hover:bg-destructive/90">Удалить</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
              </AlertDialog>}
            </div>
          </form>
        ) : null}
        {error && <div role="alert" className="mt-4 rounded-lg border border-destructive/30 bg-[#FFE8E5] p-3 text-sm text-destructive">{error} {!settings && <button type="button" onClick={() => void load()} className="ml-2 font-medium underline">Повторить</button>}</div>}
        {notice && <p role="status" className="mt-4 rounded-lg bg-[#E8F8F0] p-3 text-sm text-[#146C43]">{notice}</p>}
      </section>
      <RuntimeSettingsA fmRevision={fmRevision} />
      <p className="flex items-center gap-2 text-xs text-muted-foreground"><KeyRound className="h-4 w-4" /> Ключ используется сервером только для ваших задач.</p>
    </div>
  );
}
