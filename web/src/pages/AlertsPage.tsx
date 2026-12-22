import { ArrowUpRight, Bell, BellRing, Check, CheckCheck } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { Async, DepartmentChips, IconTile, Tabs, When } from '../components/app';
import { Button, cx, EmptyState, PageHeader } from '../components/ui';
import { useShell } from '../layout/ShellContext';
import { api, ApiError } from '../lib/api';
import { departmentLabel } from '../lib/format';
import type { NotificationItem } from '../lib/types';
import { useApi } from '../lib/useApi';

export function AlertsPage() {
  const { session } = useAuth();
  const { refreshCounts, notify } = useShell();
  const alerts = useApi<{ unreadCount: number; items: NotificationItem[] }>('/notifications');
  const [show, setShow] = useState<'all' | 'unread'>('all');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const department = session?.user.department;
  const unread = alerts.data?.unreadCount ?? 0;

  async function markRead(id?: string) {
    setBusy(true);
    setError(null);
    try {
      await api(id ? `/notifications/${id}/read` : '/notifications/read-all', { method: 'POST' });
      if (!id) notify('All alerts marked as read');
      alerts.reload();
      refreshCounts();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not mark as read. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Alerts"
        description={department ? `Approved changes that affect the ${departmentLabel[department]} team.` : 'Approved changes that affect any department.'}
        actions={
          <>
            <Tabs
              label="Show"
              value={show}
              onChange={setShow}
              tabs={[
                { id: 'all', label: 'All' },
                { id: 'unread', label: 'Unread', count: unread },
              ]}
            />
            <Button onClick={() => markRead()} busy={busy} disabled={!unread}>
              <CheckCheck aria-hidden size={15} /> Mark all as read
            </Button>
          </>
        }
      />
      {error && (
        <p role="alert" className="mb-3 text-[13px] text-rejected">
          {error}
        </p>
      )}
      <div className="panel overflow-hidden">
        <Async
          state={alerts}
          label="Loading alerts"
          empty={(a) =>
            !a.items.length ? (
              <EmptyState icon={Bell} title="No alerts yet">You are alerted here when an approved change affects your team.</EmptyState>
            ) : (
              show === 'unread' && !a.unreadCount && <EmptyState icon={CheckCheck} title="You have read everything" />
            )
          }
        >
          {(a) => (
            <ul className="divide-y divide-line-soft">
              {a.items
                .filter((n) => show === 'all' || !n.read)
                .map((n) => (
                  <li key={n.id} className={cx('flex items-start gap-3 px-5 py-4', !n.read && 'bg-[color-mix(in_srgb,var(--color-tint)_45%,white)]')}>
                    <IconTile icon={n.read ? Bell : BellRing} tone={n.read ? 'neutral' : 'brand'} />
                    <div className="min-w-0 flex-1">
                      <p className={cx(n.read ? 'text-ink' : 'font-semibold')}>
                        {n.title}
                        {!n.read && <span className="sr-only"> (unread)</span>}
                      </p>
                      <p className="mt-0.5 max-w-[80ch] text-[13px] text-muted">{n.body}</p>
                      <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px] text-muted">
                        <DepartmentChips departments={[n.department]} />
                        <When iso={n.createdAt} />
                        <Link to={`/feed?projectId=${n.changeItem.project.id}`} className="inline-flex items-center gap-0.5 font-medium text-brand hover:underline">
                          {n.changeItem.project.name} changes <ArrowUpRight aria-hidden size={13} />
                        </Link>
                      </p>
                    </div>
                    {!n.read && (
                      <Button variant="ghost" onClick={() => markRead(n.id)} disabled={busy} aria-label={`Mark "${n.title}" as read`} title="Mark as read" className="w-9 !px-0">
                        <Check aria-hidden size={16} />
                      </Button>
                    )}
                  </li>
                ))}
            </ul>
          )}
        </Async>
      </div>
    </>
  );
}
