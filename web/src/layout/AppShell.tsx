import { Bell, Building2, CircleCheck, ClipboardCheck, Files, LayoutDashboard, LogOut, Menu, X, FolderKanban, type LucideIcon } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { Avatar } from '../components/app';
import { cx } from '../components/ui';
import { api } from '../lib/api';
import { roleLabel } from '../lib/format';
import type { MaterialItem, Permission } from '../lib/types';
import { ShellContext } from './ShellContext';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  permission: Permission;
  count?: number;
}

export function AppShell() {
  const { session, logout, can } = useAuth();
  const { pathname } = useLocation();
  const [pendingReviews, setPendingReviews] = useState(0);
  const [unreadAlerts, setUnreadAlerts] = useState(0);
  const [outdatedMaterials, setOutdatedMaterials] = useState(0);
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
  const drawer = useRef<HTMLDialogElement>(null);

  const refreshCounts = useCallback(() => {
    if (can('review:read')) {
      api<unknown[]>('/reviews/queue').then((q) => setPendingReviews(q.length)).catch(() => undefined);
    }
    if (can('notification:read')) {
      api<{ unreadCount: number }>('/notifications').then((n) => setUnreadAlerts(n.unreadCount)).catch(() => undefined);
    }
    if (can('material:read')) {
      api<MaterialItem[]>('/materials')
        .then((m) => setOutdatedMaterials(m.filter((x) => x.openFlags.length > 0).length))
        .catch(() => undefined);
    }
  }, [can]);

  // Refresh on navigation and every 30 s, so alerts created by another user show up.
  useEffect(() => {
    refreshCounts();
    drawer.current?.close();
    window.scrollTo(0, 0);
  }, [refreshCounts, pathname]);
  useEffect(() => {
    const id = window.setInterval(refreshCounts, 30_000);
    return () => window.clearInterval(id);
  }, [refreshCounts]);

  const notify = useCallback((message: string) => setToast({ id: Date.now(), message }), []);
  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(id);
  }, [toast]);

  const shell = useMemo(
    () => ({ pendingReviews, unreadAlerts, outdatedMaterials, refreshCounts, notify }),
    [pendingReviews, unreadAlerts, outdatedMaterials, refreshCounts, notify],
  );
  if (!session) return null;

  const { user, organization } = session;
  const items: NavItem[] = [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, permission: 'project:read' },
    { to: '/projects', label: 'Projects', icon: FolderKanban, permission: 'project:read' },
    { to: '/reviews', label: 'Review queue', icon: ClipboardCheck, permission: 'review:read', count: pendingReviews },
    { to: '/feed', label: 'Approved changes', icon: CircleCheck, permission: 'feed:read' },
    { to: '/materials', label: 'Materials', icon: Files, permission: 'material:read', count: outdatedMaterials },
    { to: '/alerts', label: 'Alerts', icon: Bell, permission: 'notification:read', count: unreadAlerts },
  ];
  const nav = items.filter((i) => can(i.permission));
  const current = pathname.startsWith('/comparisons') ? 'Compare versions' : nav.find((i) => pathname.startsWith(i.to))?.label;

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 pt-5 pb-6">
        <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-[13px] font-bold text-brand">
          {organization.branding.shortName}
        </span>
        <div className="min-w-0 leading-tight">
          <p className="truncate text-[15px] font-semibold">{organization.branding.displayName}</p>
          <p className="truncate text-[12px] text-white/70">Project Change Desk</p>
        </div>
      </div>
      <nav aria-label="Main" className="flex-1 space-y-1 overflow-y-auto px-3">
        {nav.map(({ to, label, icon: Icon, count }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cx(
                'flex h-10 items-center gap-3 rounded-lg px-3 text-[14px] transition-colors',
                isActive || (to === '/reviews' && pathname.startsWith('/comparisons')) ? 'bg-white/15 font-medium text-white' : 'text-white/75 hover:bg-white/8 hover:text-white',
              )
            }
          >
            <Icon aria-hidden size={18} />
            <span className="flex-1 truncate">{label}</span>
            {count ? <span className="min-w-5 rounded-full bg-white px-1.5 text-center text-[11px] leading-5 font-bold text-brand">{count}</span> : null}
          </NavLink>
        ))}
      </nav>
      <div className="m-3 flex items-center gap-3 rounded-xl bg-white/8 p-3">
        <Avatar name={user.name} className="bg-white/20 text-white" />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[13px] font-medium">{user.name}</p>
          <p className="truncate text-[12px] text-white/70">{roleLabel[user.role]}</p>
        </div>
        <button onClick={logout} aria-label="Sign out" title="Sign out" className="grid h-8 w-8 place-items-center rounded-lg text-white/75 hover:bg-white/10 hover:text-white">
          <LogOut aria-hidden size={16} />
        </button>
      </div>
    </div>
  );

  return (
    <ShellContext.Provider value={shell}>
      <div className="app min-h-full lg:pl-[248px]">
        <aside className="app-side fixed inset-y-0 left-0 z-20 hidden w-[248px] lg:block">{sidebar}</aside>
        <dialog
          ref={drawer}
          aria-label="Menu"
          onClick={(e) => e.target === e.currentTarget && drawer.current?.close()}
          className="app-side app-drawer m-0 h-dvh max-h-none w-[280px] max-w-[85vw] !text-white"
        >
          <button onClick={() => drawer.current?.close()} aria-label="Close menu" className="absolute top-4 right-3 grid h-10 w-10 place-items-center rounded-lg text-white/75 hover:bg-white/10">
            <X aria-hidden size={18} />
          </button>
          {sidebar}
        </dialog>

        <header className="sticky top-0 z-10 flex h-14 items-center gap-3 border-b border-line bg-surface px-4 lg:px-8">
          <button onClick={() => drawer.current?.showModal()} aria-label="Open menu" className="-ml-2 grid h-10 w-10 place-items-center rounded-lg text-muted hover:bg-paper lg:hidden">
            <Menu aria-hidden size={20} />
          </button>
          <p className="flex min-w-0 items-center gap-2 text-[13px] text-muted">
            <Building2 aria-hidden size={15} className="hidden shrink-0 sm:block" />
            <span className="hidden sm:inline">{organization.branding.displayName}</span>
            <span aria-hidden className="hidden text-line sm:inline">/</span>
            <span className="truncate font-medium text-ink">{current ?? 'Page not found'}</span>
          </p>
          <Link
            to="/alerts"
            aria-label={unreadAlerts ? `Alerts, ${unreadAlerts} unread` : 'Alerts'}
            className="relative ml-auto grid h-10 w-10 place-items-center rounded-lg text-muted hover:bg-paper hover:text-ink"
          >
            <Bell aria-hidden size={18} />
            {unreadAlerts > 0 && (
              <span aria-hidden className="absolute top-1 right-1 min-w-4 rounded-full bg-rejected px-1 text-center text-[10px] leading-4 font-bold text-white">
                {unreadAlerts}
              </span>
            )}
          </Link>
        </header>

        <main className="mx-auto max-w-[1280px] px-4 py-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>

        <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-5 z-30 flex justify-center">
          {toast && (
            <div key={toast.id} className="app-toast pointer-events-auto flex items-center gap-2.5 rounded-xl bg-ink py-2.5 pr-2 pl-4 text-[13px] font-medium text-white shadow-xl">
              <CircleCheck aria-hidden size={16} className="shrink-0 text-[#7ddba3]" />
              {toast.message}
              <button onClick={() => setToast(null)} aria-label="Dismiss" className="grid h-7 w-7 place-items-center rounded-md text-white/70 hover:bg-white/10">
                <X aria-hidden size={14} />
              </button>
            </div>
          )}
        </div>
      </div>
    </ShellContext.Provider>
  );
}
