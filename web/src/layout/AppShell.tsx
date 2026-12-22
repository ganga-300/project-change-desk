import { useCallback, useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { cx } from '../components/ui';
import { api } from '../lib/api';
import { roleLabel } from '../lib/format';
import type { MaterialItem, Permission } from '../lib/types';
import { ShellContext } from './ShellContext';

interface NavItem {
  to: string;
  label: string;
  permission: Permission;
  count?: number;
}

export function AppShell() {
  const { session, logout, can } = useAuth();
  const location = useLocation();
  const signOut = logout;
  const [pendingReviews, setPendingReviews] = useState(0);
  const [unreadAlerts, setUnreadAlerts] = useState(0);
  const [outdatedMaterials, setOutdatedMaterials] = useState(0);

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
  useEffect(() => refreshCounts(), [refreshCounts, location.pathname]);
  useEffect(() => {
    const id = window.setInterval(refreshCounts, 30_000);
    return () => window.clearInterval(id);
  }, [refreshCounts]);

  const shell = useMemo(() => ({ pendingReviews, unreadAlerts, refreshCounts }), [pendingReviews, unreadAlerts, refreshCounts]);
  if (!session) return null;

  const { user, organization } = session;
  const nav: NavItem[] = [
    { to: '/dashboard', label: 'Overview', permission: 'project:read' },
    { to: '/projects', label: 'Projects', permission: 'project:read' },
    { to: '/reviews', label: 'Review queue', permission: 'review:read', count: pendingReviews },
    { to: '/feed', label: 'Approved changes', permission: 'feed:read' },
    { to: '/materials', label: 'Materials', permission: 'material:read', count: outdatedMaterials },
    { to: '/alerts', label: 'Alerts', permission: 'notification:read', count: unreadAlerts },
  ];

  return (
    <ShellContext.Provider value={shell}>
      <div className="flex min-h-full flex-col md:flex-row">
        <aside className="flex shrink-0 flex-col border-b border-line bg-surface md:sticky md:top-0 md:h-screen md:w-56 md:border-r md:border-b-0">
          <div className="flex items-center gap-2.5 px-4 py-3.5 md:border-b md:border-line">
            <span
              aria-hidden
              className="grid h-8 w-8 shrink-0 place-items-center rounded-[var(--radius-md)] bg-brand text-[13px] font-semibold text-white"
            >
              {organization.branding.shortName}
            </span>
            <div className="min-w-0 leading-tight">
              <p className="truncate font-semibold">{organization.branding.displayName}</p>
              <p className="truncate text-[12px] text-muted">Project Change Desk</p>
            </div>
          </div>

          <nav aria-label="Main" className="flex gap-1 overflow-x-auto px-2 pb-2 md:flex-1 md:flex-col md:gap-0.5 md:overflow-visible md:py-3">
            {nav
              .filter((item) => can(item.permission))
              .map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cx(
                      'flex items-center justify-between gap-3 whitespace-nowrap rounded-[var(--radius-md)] px-2.5 py-1.5 text-[13px]',
                      isActive ? 'bg-paper font-medium text-ink shadow-[inset_2px_0_0_var(--color-brand)]' : 'text-muted hover:bg-paper hover:text-ink',
                    )
                  }
                >
                  {item.label}
                  {item.count ? (
                    <span className="min-w-5 rounded-[var(--radius-sm)] bg-brand px-1.5 text-center text-[11px] font-semibold leading-[18px] text-white">
                      {item.count}
                    </span>
                  ) : null}
                </NavLink>
              ))}
          </nav>

          <div className="hidden border-t border-line px-4 py-3 md:block">
            <p className="truncate text-[13px] font-medium">{user.name}</p>
            <p className="truncate text-[12px] text-muted">{roleLabel[user.role]}</p>
            <button onClick={signOut} className="mt-2 text-[12px] text-muted underline-offset-2 hover:text-ink hover:underline">
              Sign out
            </button>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-5 md:px-8 md:py-7">
          <div className="mx-auto max-w-[1180px]">
            <Outlet />
          </div>
          <div className="mt-10 flex items-center justify-between border-t border-line pt-3 text-[12px] text-muted md:hidden">
            <span>
              {user.name}, {roleLabel[user.role]}
            </span>
            <button onClick={signOut} className="underline-offset-2 hover:underline">
              Sign out
            </button>
          </div>
        </main>
      </div>
    </ShellContext.Provider>
  );
}
