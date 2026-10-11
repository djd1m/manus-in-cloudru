'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LayoutDashboard, LogOut, Menu, Plus, Settings2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/stores/auth-store';
import { useTaskStore } from '@/stores/task-store';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

export function NavBar() {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuthStore();
  const { tasks, fetchTasks } = useTaskStore();

  useEffect(() => { void fetchTasks(); }, [fetchTasks]);
  useEffect(() => { setOpen(false); }, [pathname]);

  async function handleLogout() {
    try {
      await logout();
      router.push('/login');
    } catch {
      toast.error('Не удалось выйти. Повторите попытку.');
    }
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <Link href="/tasks" className="flex items-center gap-3 px-5 py-6" aria-label="Cloud.ru Manus, задачи">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary font-bold text-[#222]">C</span>
        <span className="text-base font-semibold tracking-tight">Cloud.ru Manus</span>
      </Link>
      <div className="px-3">
        <Link href="/tasks#compose" onClick={() => setOpen(false)} className="flex h-10 items-center justify-center gap-2 rounded-[6px] bg-primary px-3 font-medium hover:bg-[#1FB96D]">
          <Plus className="h-4 w-4" /> Новая задача
        </Link>
      </div>
      <nav className="mt-6 space-y-1 px-3" aria-label="Основная навигация">
        <Link href="/tasks" className={cn('flex items-center gap-3 rounded-[6px] px-3 py-2 text-sm hover:bg-[#F5F5F5]', pathname.startsWith('/tasks') && 'bg-[#F5F5F5] font-medium')}>
          <LayoutDashboard className="h-4 w-4" /> Задачи
        </Link>
        <Link href="/settings" className={cn('flex items-center gap-3 rounded-[6px] px-3 py-2 text-sm hover:bg-[#F5F5F5]', pathname.startsWith('/settings') && 'bg-[#F5F5F5] font-medium')}>
          <Settings2 className="h-4 w-4" /> Личный кабинет
        </Link>
      </nav>
      <div className="mt-7 min-h-0 flex-1 overflow-y-auto px-3">
        <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Недавние задачи</p>
        {tasks.length === 0 ? (
          <p className="px-3 py-2 text-xs text-muted-foreground">История появится после первой задачи.</p>
        ) : tasks.slice(0, 12).map((task) => (
          <Link key={task.id} href={`/tasks/${task.id}`} className={cn('block truncate rounded-[6px] px-3 py-2 text-sm text-muted-foreground hover:bg-[#F5F5F5] hover:text-foreground', pathname === `/tasks/${task.id}` && 'bg-[#F5F5F5] text-foreground')} title={task.text}>
            {task.text}
          </Link>
        ))}
      </div>
      <div className="border-t border-border p-3">
        <div className="flex items-center gap-3 rounded-lg px-2 py-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E8F8F0] text-xs font-semibold">{user?.name?.slice(0, 1).toUpperCase() || 'П'}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{user?.name}</p>
            <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
          </div>
          <Button variant="ghost" size="icon" onClick={handleLogout} aria-label="Выйти" title="Выйти"><LogOut className="h-4 w-4" /></Button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-border bg-white md:block">{sidebar}</aside>
      <header className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between border-b border-border bg-white px-4 md:hidden">
        <Link href="/tasks" className="font-semibold">Cloud.ru Manus</Link>
        <Button variant="ghost" size="icon" onClick={() => setOpen(!open)} aria-label={open ? 'Закрыть меню' : 'Открыть меню'} aria-expanded={open}>
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </header>
      {open && <>
        <button className="fixed inset-0 z-40 bg-black/20 md:hidden" aria-label="Закрыть меню" onClick={() => setOpen(false)} />
        <aside className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] border-r border-border bg-white shadow-lg md:hidden">{sidebar}</aside>
      </>}
    </>
  );
}
