import { Bell, CircleAlert, CircleCheck, ClipboardCheck, Clock, Files, FolderKanban, PartyPopper, Upload, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { Async, Card, ChangeDiff, DecisionProgress, DepartmentChips, IconTile, linkButton, When, type IconTone, type Loaded } from '../components/app';
import { ComparisonStatusBadge, VersionStatusBadge } from '../components/StatusBadges';
import { Badge, cx, EmptyState, PageHeader } from '../components/ui';
import { departmentLabel } from '../lib/format';
import type { FeedItem, MaterialItem, NotificationItem, ProjectListItem, QueueItem } from '../lib/types';
import { useApi } from '../lib/useApi';

type Alerts = { unreadCount: number; items: NotificationItem[] };
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/**
 * Signed-in home. Every figure comes from the same endpoints as the detailed screens, so it is
 * scoped to the user's organisation and role by the API; nothing here is computed from mock data.
 */
export function DashboardPage() {
  const { session, can } = useAuth();
  const canReview = can('review:read');
  const projects = useApi<ProjectListItem[]>('/projects');
  const queue = useApi<QueueItem[]>(canReview ? '/reviews/queue' : null);
  const feed = useApi<FeedItem[]>('/feed');
  const alerts = useApi<Alerts>('/notifications');
  const materials = useApi<MaterialItem[]>('/materials');

  if (!session) return null;
  const { user, organization } = session;
  const awaiting = queue.data?.reduce((n, q) => n + q.counts.pending, 0);
  const outdated = materials.data?.filter((m) => m.openFlags.length > 0).length;

  return (
    <>
      <PageHeader title="Overview" description={`What is happening across ${organization.branding.displayName}'s projects.`} />

      <NextStep projects={projects.data} queue={queue.data} alerts={alerts.data} materials={materials.data} />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {canReview ? (
          <Stat label="To decide" value={awaiting} to="/reviews" icon={ClipboardCheck} tone={awaiting ? 'pending' : 'neutral'} hint={queue.data && `Changes in ${plural(queue.data.length, 'revision')}`} />
        ) : (
          <Stat label="Projects" value={projects.data?.length} to="/projects" icon={FolderKanban} tone="brand" hint="With a shared brief" />
        )}
        <Stat label="Approved" value={feed.data?.length} to="/feed" icon={CircleCheck} tone="approved" hint="Changes safe to use" />
        <Stat label="To update" value={outdated} to="/materials" icon={Files} tone={outdated ? 'pending' : 'neutral'} hint={materials.data && `Of ${plural(materials.data.length, 'material')}`} />
        <Stat label="Unread alerts" value={alerts.data?.unreadCount} to="/alerts" icon={Bell} tone={alerts.data?.unreadCount ? 'brand' : 'neutral'} hint={user.department ? `For ${departmentLabel[user.department]}` : 'All departments'} />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="grid min-w-0 gap-6">
          {/* With an empty queue the next-step panel already says so. */}
          {canReview && queue.data?.length !== 0 && <ReviewCard queue={queue} />}
          <FeedCard feed={feed} />
        </div>
        <div className="grid min-w-0 gap-6">
          <ProjectsCard projects={projects} />
          <AlertsCard alerts={alerts} />
        </div>
      </div>
    </>
  );
}

interface Step {
  icon: LucideIcon;
  tone: IconTone;
  title: string;
  body: string;
  to?: string;
  action?: string;
}

/** The single most useful thing this role can do now, worked out from live data. */
function NextStep({ projects, queue, alerts, materials }: { projects: ProjectListItem[] | null; queue: QueueItem[] | null; alerts: Alerts | null; materials: MaterialItem[] | null }) {
  const { can } = useAuth();
  const step = ((): Step | null => {
    if (can('review:read')) {
      if (!queue || !projects) return null;
      const failed = queue.find((q) => q.status === 'FAILED');
      if (failed) {
        return {
          icon: CircleAlert,
          tone: 'rejected',
          title: `The comparison for ${failed.project.name} did not finish`,
          body: `Version ${failed.targetVersion.versionNumber} is saved. Run the comparison again to continue.`,
          to: `/comparisons/${failed.id}`,
          action: 'Open and retry',
        };
      }
      const waiting = queue.find((q) => q.counts.pending > 0) ?? queue[0];
      if (waiting && can('change:review')) {
        const n = waiting.counts.pending;
        return {
          icon: ClipboardCheck,
          tone: 'pending',
          title: n ? `${plural(n, 'change')} in ${waiting.project.name} ${n === 1 ? 'needs' : 'need'} your decision` : `${waiting.project.name} is waiting for your review`,
          body: `Version ${waiting.baseVersion.versionNumber} to ${waiting.targetVersion.versionNumber}. Teams are told as soon as you approve.`,
          to: `/comparisons/${waiting.id}`,
          action: 'Review now',
        };
      }
      if (can('document:upload')) {
        const free = projects.find((p) => !queue.some((q) => q.project.id === p.id));
        if (free) {
          return {
            icon: Upload,
            tone: 'brand',
            title: free.versionCount ? `Has the ${free.name} brief changed?` : `Add the first brief for ${free.name}`,
            body: free.versionCount
              ? `Upload version ${free.versionCount + 1} and the differences go to a reviewer.`
              : 'It becomes the baseline that later versions are compared with.',
            to: `/projects/${free.id}`,
            action: `Upload version ${free.versionCount + 1}`,
          };
        }
        if (waiting) {
          return { icon: Clock, tone: 'pending', title: `${waiting.project.name} version ${waiting.targetVersion.versionNumber} is with a reviewer`, body: 'You can upload the next version once it is decided.', to: `/comparisons/${waiting.id}`, action: 'View changes' };
        }
      }
      return { icon: PartyPopper, tone: 'approved', title: 'Nothing is waiting for you', body: 'New revisions appear here as soon as they are uploaded and compared.' };
    }
    if (!materials || !alerts) return null;
    const outdated = materials.filter((m) => m.openFlags.length > 0);
    if (outdated.length) {
      return {
        icon: Files,
        tone: 'pending',
        title: `${plural(outdated.length, 'material')} ${outdated.length === 1 ? 'needs' : 'need'} an update`,
        body: `${outdated.slice(0, 2).map((m) => m.name).join(' and ')}${outdated.length > 2 ? ` and ${outdated.length - 2} more` : ''}. An approved change made ${outdated.length === 1 ? 'it' : 'them'} out of date.`,
        to: '/materials',
        action: 'See what to change',
      };
    }
    if (alerts.unreadCount) {
      return { icon: Bell, tone: 'brand', title: `${plural(alerts.unreadCount, 'new alert')} for your team`, body: 'Approved changes that affect your work.', to: '/alerts', action: 'Read alerts' };
    }
    if (!materials.length) {
      return { icon: Files, tone: 'brand', title: 'List the materials you look after', body: 'Add brochures, decks and web pages. You are told when an approved change makes one out of date.', to: '/materials', action: 'Add materials' };
    }
    return { icon: PartyPopper, tone: 'approved', title: 'Everything is up to date', body: 'You will see it here when an approved change affects your materials.' };
  })();

  if (!step) return <div aria-hidden className="skeleton mb-6 h-[84px] !rounded-xl" />;
  return (
    <section aria-label="Next step" className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-[var(--color-tint-line)] bg-[var(--color-tint)] px-5 py-4">
      <IconTile icon={step.icon} tone={step.tone} solid />
      <div className="min-w-0 flex-1 basis-[220px]">
        <h2 className="text-[16px]">{step.title}</h2>
        <p className="text-[13px] text-muted">{step.body}</p>
      </div>
      {step.to && (
        <Link to={step.to} className={linkButton.primary}>
          {step.action}
        </Link>
      )}
    </section>
  );
}

function Stat({ label, value, hint, to, icon, tone }: { label: string; value: number | undefined; hint?: string | null; to: string; icon: LucideIcon; tone: IconTone }) {
  return (
    <Link to={to} className="panel app-link block p-4">
      <span className="flex items-start justify-between gap-2">
        <span className="text-[13px] font-medium text-muted">{label}</span>
        <IconTile icon={icon} tone={tone} size="sm" />
      </span>
      {value === undefined ? <span aria-hidden className="skeleton mt-1 block h-8 w-10" /> : <span className="block text-[28px] leading-9 font-semibold tracking-[-0.02em]">{value}</span>}
      <span className="block min-h-[18px] text-[12px] text-muted">{hint}</span>
    </Link>
  );
}

function ReviewCard({ queue }: { queue: Loaded<QueueItem[]> }) {
  return (
    <Card title="In review" icon={ClipboardCheck} link={{ to: '/reviews', label: 'Review queue' }}>
      <Async state={queue} label="Loading reviews" empty={() => null}>
        {(q) => (
          <ul className="divide-y divide-line-soft">
            {q.map((item) => (
              <li key={item.id}>
                <Link to={`/comparisons/${item.id}`} className="grid items-center gap-x-6 gap-y-3 px-5 py-4 hover:bg-paper sm:grid-cols-[minmax(0,1fr)_160px]">
                  <span className="min-w-0">
                    <span className="block font-medium">
                      {item.project.name}, version {item.baseVersion.versionNumber} to {item.targetVersion.versionNumber}
                    </span>
                    <span className="block text-[12px] text-muted">
                      {item.targetVersion.uploadedBy ? `${item.targetVersion.uploadedBy.name}, ` : ''}
                      <When iso={item.targetVersion.uploadedAt} />
                    </span>
                  </span>
                  {item.status === 'COMPLETED' && item.counts.total > 0 ? <DecisionProgress {...item.counts} /> : <span><ComparisonStatusBadge status={item.status} /></span>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Async>
    </Card>
  );
}

function FeedCard({ feed }: { feed: Loaded<FeedItem[]> }) {
  return (
    <Card title="Recently approved" icon={CircleCheck} link={{ to: '/feed', label: 'View all' }}>
      <Async state={feed} label="Loading approved changes" empty={(f) => !f.length && <EmptyState icon={CircleCheck} title="No approved changes yet">Changes appear here once a reviewer approves them.</EmptyState>}>
        {(f) => (
          <ul className="divide-y divide-line-soft">
            {f.slice(0, 5).map((c) => (
              <li key={c.id} className="px-5 py-4">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="font-medium">{c.field}</span>
                  <span className="text-[12px] text-muted">
                    {c.project.name}, <When iso={c.decidedAt} />
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                  <ChangeDiff oldValue={c.oldValue} newValue={c.newValue} />
                  <DepartmentChips departments={c.departments} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Async>
    </Card>
  );
}

function ProjectsCard({ projects }: { projects: Loaded<ProjectListItem[]> }) {
  return (
    <Card title="Projects" icon={FolderKanban} link={{ to: '/projects', label: 'View all' }}>
      <Async state={projects} label="Loading projects" empty={(p) => !p.length && <EmptyState icon={FolderKanban} title="No projects yet" />}>
        {(p) => (
          <ul className="divide-y divide-line-soft">
            {p.slice(0, 6).map((proj) => (
              <li key={proj.id}>
                <Link to={`/projects/${proj.id}`} className="flex flex-wrap items-center gap-3 px-5 py-3.5 hover:bg-paper">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{proj.name}</span>
                    <span className="block text-[12px] text-muted">{proj.currentVersion ? `Current: version ${proj.currentVersion.versionNumber}` : 'No brief uploaded'}</span>
                  </span>
                  {proj.pendingChangeCount ? <Badge tone="pending">{proj.pendingChangeCount} awaiting</Badge> : proj.currentVersion && <VersionStatusBadge status={proj.currentVersion.status} />}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Async>
    </Card>
  );
}

function AlertsCard({ alerts }: { alerts: Loaded<Alerts> }) {
  return (
    <Card title="Latest alerts" icon={Bell} link={{ to: '/alerts', label: 'View all' }}>
      <Async state={alerts} label="Loading alerts" empty={(a) => !a.items.length && <EmptyState icon={Bell} title="No alerts yet">You are alerted when an approved change affects your team.</EmptyState>}>
        {(a) => (
          <ul className="divide-y divide-line-soft">
            {a.items.slice(0, 5).map((n) => (
              <li key={n.id} className="flex items-start gap-3 px-5 py-3.5">
                <span aria-hidden className={cx('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.read ? 'bg-line' : 'bg-brand')} />
                <span className="min-w-0">
                  <span className={cx('block text-[13px]', !n.read && 'font-medium')}>
                    {n.title}
                    {!n.read && <span className="sr-only"> (unread)</span>}
                  </span>
                  <span className="block text-[12px] text-muted">
                    {departmentLabel[n.department]}, <When iso={n.createdAt} />
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Async>
    </Card>
  );
}
