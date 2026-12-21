import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { ChangeValue } from '../components/ChangeBits';
import { ComparisonStatusBadge, VersionStatusBadge } from '../components/StatusBadges';
import { Badge, ErrorBlock, LoadingBlock, PageHeader } from '../components/ui';
import { departmentLabel, formatDate, formatDateTime, roleLabel } from '../lib/format';
import type { FeedItem, NotificationItem, ProjectListItem, QueueItem } from '../lib/types';
import { useApi } from '../lib/useApi';

/**
 * Signed-in home. Every figure comes from the same endpoints as the detailed screens, so it is
 * scoped to the user's organisation and role by the API; nothing here is computed from mock data.
 */
export function DashboardPage() {
  const { session, can } = useAuth();
  const projects = useApi<ProjectListItem[]>('/projects');
  const queue = useApi<QueueItem[]>(can('review:read') ? '/reviews/queue' : null);
  const feed = useApi<FeedItem[]>('/feed');
  const alerts = useApi<{ unreadCount: number; items: NotificationItem[] }>('/notifications');

  if (!session) return null;
  const { user, organization } = session;
  const role = user.role;
  const awaiting = queue.data?.reduce((n, q) => n + q.counts.pending, 0) ?? 0;

  const figures: { label: string; value: number | undefined; to: string; hint: string }[] = [
    { label: 'Projects', value: projects.data?.length, to: '/projects', hint: 'In your organisation' },
    ...(can('review:read')
      ? [{ label: 'Changes awaiting decision', value: queue.data ? awaiting : undefined, to: '/reviews', hint: `${queue.data?.length ?? 0} revision(s) in review` }]
      : []),
    { label: 'Approved changes', value: feed.data?.length, to: '/feed', hint: 'Current across all projects' },
    { label: 'Unread alerts', value: alerts.data?.unreadCount, to: '/alerts', hint: user.department ? `For ${departmentLabel[user.department]}` : 'All departments' },
  ];

  return (
    <>
      <PageHeader
        title="Overview"
        description={`${organization.branding.displayName} workspace. Signed in as ${user.name}, ${roleLabel[role]}.`}
        actions={
          role === 'DESIGNER' ? (
            <Link to="/projects" className="btn-primary h-8 px-3 text-[13px]">
              Upload a revision
            </Link>
          ) : role === 'REVIEWER' && awaiting > 0 ? (
            <Link to="/reviews" className="btn-primary h-8 px-3 text-[13px]">
              Open review queue
            </Link>
          ) : null
        }
      />

      <div className="panel grid grid-cols-2 divide-line lg:flex lg:divide-x">
        {figures.map((f, i) => (
          <Link
            key={f.label}
            to={f.to}
            className={`group flex-1 px-4 py-4 hover:bg-paper ${i % 2 === 1 ? 'border-l border-line lg:border-l-0' : ''} ${i >= 2 ? 'border-t border-line lg:border-t-0' : ''}`}
          >
            <span className="block text-[12px] text-muted">{f.label}</span>
            <span className="mt-1 block text-[26px] leading-none font-semibold tabular-nums">{f.value ?? '–'}</span>
            <span className="mt-1.5 block text-[12px] text-muted group-hover:text-ink">{f.hint}</span>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="flex min-w-0 flex-col gap-6">
          {can('review:read') ? <ReviewPanel role={role} queue={queue} /> : <AlertsPanel alerts={alerts} />}
          <ProjectsPanel projects={projects} />
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <FeedPanel feed={feed} />
          {can('review:read') && <AlertsPanel alerts={alerts} />}
        </div>
      </div>
    </>
  );
}

function Panel({ title, link, children }: { title: string; link?: { to: string; label: string }; children: ReactNode }) {
  return (
    <section className="panel min-w-0">
      <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <h2 className="text-[14px]">{title}</h2>
        {link && (
          <Link to={link.to} className="text-[13px] text-muted underline-offset-2 hover:text-ink hover:underline">
            {link.label}
          </Link>
        )}
      </header>
      {children}
    </section>
  );
}

type Loaded<T> = { data: T | null; error: Error | null; loading: boolean; reload: () => void };

function PanelBody<T>({ state, empty, children }: { state: Loaded<T>; empty: (d: T) => ReactNode | null; children: (d: T) => ReactNode }) {
  if (state.loading && !state.data) return <LoadingBlock />;
  if (state.error) {
    return (
      <div className="p-3">
        <ErrorBlock error={state.error} onRetry={state.reload} />
      </div>
    );
  }
  if (!state.data) return null;
  const e = empty(state.data);
  return e ? <p className="px-4 py-6 text-[13px] text-muted">{e}</p> : <>{children(state.data)}</>;
}

function ReviewPanel({ role, queue }: { role: string; queue: Loaded<QueueItem[]> }) {
  return (
    <Panel title={role === 'REVIEWER' ? 'Needs your decision' : 'Revisions in review'} link={{ to: '/reviews', label: 'Review queue' }}>
      <PanelBody
        state={queue}
        empty={(q) =>
          q.length === 0
            ? role === 'REVIEWER'
              ? 'Nothing to review. New revisions appear here as soon as they are analysed.'
              : 'No revisions in review. Open a project to upload a new version of its brief.'
            : null
        }
      >
        {(q) => (
          <ul className="divide-y divide-line-soft">
            {q.map((item) => (
              <li key={item.id}>
                <Link to={`/comparisons/${item.id}`} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-paper">
                  <span className="min-w-0">
                    <span className="block font-medium">
                      {item.project.name}, version {item.baseVersion.versionNumber} to {item.targetVersion.versionNumber}
                    </span>
                    <span className="block text-[12px] text-muted">
                      Uploaded {formatDateTime(item.targetVersion.uploadedAt)}
                      {item.targetVersion.uploadedBy ? ` by ${item.targetVersion.uploadedBy.name}` : ''}
                    </span>
                  </span>
                  {item.status === 'COMPLETED' ? (
                    <Badge tone={item.counts.pending ? 'pending' : 'approved'}>
                      {item.counts.pending ? `${item.counts.pending} of ${item.counts.total} awaiting decision` : 'All decided'}
                    </Badge>
                  ) : (
                    <ComparisonStatusBadge status={item.status} />
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </PanelBody>
    </Panel>
  );
}

function AlertsPanel({ alerts }: { alerts: Loaded<{ unreadCount: number; items: NotificationItem[] }> }) {
  return (
    <Panel title="Latest alerts" link={{ to: '/alerts', label: 'All alerts' }}>
      <PanelBody state={alerts} empty={(a) => (a.items.length === 0 ? 'No alerts yet. You are alerted when a change affecting your team is approved.' : null)}>
        {(a) => (
          <ul className="divide-y divide-line-soft">
            {a.items.slice(0, 5).map((n) => (
              <li key={n.id} className="flex items-start gap-3 px-4 py-3">
                <span aria-hidden className={`mt-1.5 h-2 w-2 shrink-0 rounded-[1px] ${n.read ? 'bg-line' : 'bg-brand'}`} />
                <span className="min-w-0">
                  <span className={`block ${n.read ? '' : 'font-medium'}`}>
                    {n.title}
                    {!n.read && <span className="sr-only"> (unread)</span>}
                  </span>
                  <span className="block text-[12px] text-muted">
                    {n.changeItem.project.name}, {departmentLabel[n.department]}, {formatDateTime(n.createdAt)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </PanelBody>
    </Panel>
  );
}

function FeedPanel({ feed }: { feed: Loaded<FeedItem[]> }) {
  return (
    <Panel title="Recently approved" link={{ to: '/feed', label: 'All approved changes' }}>
      <PanelBody state={feed} empty={(f) => (f.length === 0 ? 'No approved changes yet. Changes appear here once a reviewer approves them.' : null)}>
        {(f) => (
          <ul className="divide-y divide-line-soft">
            {f.slice(0, 5).map((c) => (
              <li key={c.id} className="px-4 py-3">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-medium">{c.field}</span>
                  <span className="shrink-0 text-[12px] text-muted">{formatDate(c.decidedAt)}</span>
                </div>
                <p className="mt-0.5 text-[13px]">
                  <ChangeValue oldValue={c.oldValue} newValue={c.newValue} />
                </p>
                <p className="mt-0.5 text-[12px] text-muted">
                  {c.project.name}. {c.departments.map((d) => departmentLabel[d]).join(', ')}
                </p>
              </li>
            ))}
          </ul>
        )}
      </PanelBody>
    </Panel>
  );
}

function ProjectsPanel({ projects }: { projects: Loaded<ProjectListItem[]> }) {
  return (
    <Panel title="Projects" link={{ to: '/projects', label: 'All projects' }}>
      <PanelBody state={projects} empty={(p) => (p.length === 0 ? 'No projects yet.' : null)}>
        {(p) => (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Current version</th>
                  <th>Review</th>
                </tr>
              </thead>
              <tbody>
                {p.map((proj) => (
                  <tr key={proj.id}>
                    <td>
                      <Link to={`/projects/${proj.id}`} className="font-medium underline-offset-2 hover:underline">
                        {proj.name}
                      </Link>
                      <span className="block text-[12px] text-muted">{proj.code}</span>
                    </td>
                    <td>
                      {proj.currentVersion ? (
                        <span className="flex flex-wrap items-center gap-2">
                          Version {proj.currentVersion.versionNumber}
                          <VersionStatusBadge status={proj.currentVersion.status} />
                        </span>
                      ) : (
                        <span className="text-muted">No brief uploaded</span>
                      )}
                    </td>
                    <td>{proj.pendingChangeCount ? <Badge tone="pending">{proj.pendingChangeCount} awaiting decision</Badge> : <span className="text-muted">Up to date</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </PanelBody>
    </Panel>
  );
}
