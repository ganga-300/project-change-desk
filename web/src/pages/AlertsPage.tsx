import { useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { Badge, Button, cx, EmptyState, ErrorBlock, LoadingBlock, PageHeader } from '../components/ui';
import { useShell } from '../layout/ShellContext';
import { api } from '../lib/api';
import { departmentLabel, formatDateTime } from '../lib/format';
import type { NotificationItem } from '../lib/types';
import { useApi } from '../lib/useApi';

export function AlertsPage() {
  const { session } = useAuth();
  const { refreshCounts } = useShell();
  const { data, error, loading, reload } = useApi<{ unreadCount: number; items: NotificationItem[] }>('/notifications');
  const [busy, setBusy] = useState(false);

  const department = session?.user.department;
  const scope = department ? `Alerts for the ${departmentLabel[department]} team` : 'Alerts for every department in your organisation';

  async function markRead(id?: string) {
    setBusy(true);
    try {
      await api(id ? `/notifications/${id}/read` : '/notifications/read-all', { method: 'POST' });
      reload();
      refreshCounts();
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Alerts"
        description={`${scope}, created when a reviewer approves a change.`}
        actions={
          data && data.unreadCount > 0 ? (
            <Button onClick={() => markRead()} busy={busy}>
              Mark all as read
            </Button>
          ) : undefined
        }
      />
      {loading && !data ? (
        <LoadingBlock label="Loading alerts" />
      ) : error ? (
        <ErrorBlock error={error} onRetry={reload} />
      ) : !data?.items.length ? (
        <EmptyState title="No alerts">You will be alerted here when an approved change affects your team.</EmptyState>
      ) : (
        <ul className="panel divide-y divide-line-soft">
          {data.items.map((n) => (
            <li key={n.id} className={cx('flex flex-wrap items-start justify-between gap-3 px-4 py-3', !n.read && 'shadow-[inset_3px_0_0_var(--color-brand)]')}>
              <div className="min-w-0 max-w-[80ch]">
                <p className={cx('text-[14px]', n.read ? 'text-muted' : 'font-medium')}>{n.title}</p>
                <p className="mt-0.5 text-[13px] text-muted">{n.body}</p>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-faint">
                  <Badge tone="neutral">{departmentLabel[n.department]}</Badge>
                  {formatDateTime(n.createdAt)}
                  <Link to={`/feed?projectId=${n.changeItem.project.id}`} className="text-brand hover:underline">
                    {n.changeItem.project.name} approved changes
                  </Link>
                </p>
              </div>
              {!n.read && (
                <Button variant="ghost" onClick={() => markRead(n.id)} disabled={busy}>
                  Mark as read
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
