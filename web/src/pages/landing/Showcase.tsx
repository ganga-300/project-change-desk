import { useState, type CSSProperties, type ReactNode } from 'react';
import { ChangeValue } from '../../components/ChangeBits';
import { Badge, cx } from '../../components/ui';

/* ------------------------------------------------------------------ Roles */

const ROLES: { key: string; label: string; summary: string; can: string[]; cannot: string[]; screen: ReactNode }[] = [
  {
    key: 'designer',
    label: 'Designer',
    summary: 'Owns the brief. Uploads each revision and follows its review.',
    can: ['Upload a revised brief', 'See the analysis and review status', 'Retry an analysis that failed'],
    cannot: ['Approve or reject a change'],
    screen: (
      <MiniList
        title="Revisions in review"
        rows={[{ title: 'Cedar Heights, version 1 to 2', meta: 'Uploaded by Alpha Designer', badge: <Badge tone="pending">2 of 3 awaiting decision</Badge> }]}
      />
    ),
  },
  {
    key: 'reviewer',
    label: 'Reviewer',
    summary: 'Decides what becomes the current brief, one change at a time.',
    can: ['Approve or reject each change', 'Comment on every decision', 'See the full decision history'],
    cannot: ['Upload briefs'],
    screen: (
      <MiniList
        title="Needs your decision"
        rows={[
          { title: 'Entrance facade', meta: <ChangeValue oldValue="limestone" newValue="terracotta" />, badge: <Badge tone="pending">Awaiting decision</Badge> },
          { title: 'Clubhouse area', meta: <ChangeValue oldValue="1,200 sqm" newValue="1,350 sqm" />, badge: <Badge tone="approved">Approved</Badge> },
        ]}
      />
    ),
  },
  {
    key: 'marketing',
    label: 'Marketing',
    summary: 'Hears about a change only once it is approved, with what to do about it.',
    can: ['See approved changes across projects', 'Get alerts for the Marketing team', 'Filter changes by project and team'],
    cannot: ['Upload, approve or see unreviewed changes'],
    screen: (
      <MiniList
        title="Alerts for Marketing"
        rows={[
          { title: 'Facade material approved', meta: 'Update brochure renders and the sales deck.', badge: <span className="h-2 w-2 rounded-[1px] bg-brand" /> },
          { title: 'Sales gallery date moved', meta: 'Reschedule launch invitations.', badge: <span className="h-2 w-2 rounded-[1px] bg-brand" /> },
        ]}
      />
    ),
  },
];

export function RolesTabs() {
  const [active, setActive] = useState(1);
  const role = ROLES[active];
  return (
    <div>
      <div role="tablist" aria-label="Roles" className="inline-flex rounded-[8px] border border-line bg-paper p-1">
        {ROLES.map((r, i) => (
          <button
            key={r.key}
            role="tab"
            id={`role-tab-${r.key}`}
            aria-selected={i === active}
            aria-controls="role-panel"
            onClick={() => setActive(i)}
            className={cx(
              'rounded-[6px] px-4 py-1.5 text-[14px] font-medium transition-[background-color,color,box-shadow] duration-200',
              i === active ? 'bg-surface text-ink shadow-[0_1px_3px_rgba(13,34,54,0.15)]' : 'text-muted hover:text-ink',
            )}
          >
            {r.label}
          </button>
        ))}
      </div>

      <div id="role-panel" role="tabpanel" aria-labelledby={`role-tab-${role.key}`} key={role.key} className="fade-swap mt-6 grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-10">
        <div>
          <p className="text-[20px] font-semibold leading-snug">{role.summary}</p>
          <ul className="mt-5 space-y-2.5 text-[15px]">
            {role.can.map((c) => (
              <li key={c} className="flex items-start gap-2.5">
                <Tick />
                {c}
              </li>
            ))}
            {role.cannot.map((c) => (
              <li key={c} className="flex items-start gap-2.5 text-muted">
                <Cross />
                {c}
              </li>
            ))}
          </ul>
          <p className="mt-5 text-[13px] text-muted">Checked by the API on every request. Hiding a button is never the protection.</p>
        </div>
        <div className="stage rounded-[12px] p-4 sm:p-7">{role.screen}</div>
      </div>
    </div>
  );
}

function MiniList({ title, rows }: { title: string; rows: { title: string; meta: ReactNode; badge: ReactNode }[] }) {
  return (
    <div aria-hidden className="overflow-hidden rounded-[8px] border border-line bg-surface text-[13px] shadow-[0_24px_50px_-28px_rgba(13,34,54,0.55)]">
      <div className="border-b border-line bg-paper px-4 py-2.5 font-medium">{title}</div>
      <ul className="divide-y divide-line-soft">
        {rows.map((r) => (
          <li key={r.title} className="flex items-center justify-between gap-3 px-4 py-3">
            <span className="min-w-0">
              <span className="block font-medium">{r.title}</span>
              <span className="block text-[12.5px] text-muted">{r.meta}</span>
            </span>
            <span className="shrink-0">{r.badge}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const Tick = () => (
  <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden className="mt-0.5 shrink-0 text-approved">
    <path d="M3.5 8.5 L6.5 11.5 L12.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Cross = () => (
  <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden className="mt-0.5 shrink-0 text-faint">
    <path d="M4.5 4.5 L11.5 11.5 M11.5 4.5 L4.5 11.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

/* ---------------------------------------------------------- Organisations */

const TENANTS = [
  { key: 'alpha', mark: 'AL', name: 'Alpha', color: '#1f4e79', project: 'Cedar Heights', policy: 'standard', policyText: 'A comment is required to reject a change.' },
  { key: 'beta', mark: 'BE', name: 'Beta', color: '#2f5d50', project: 'Maple Court', policy: 'strict', policyText: 'A comment is required for every decision.' },
];

/** Switch organisation and the same product re-themes: branding and approval policy are data. */
export function TenantDemo() {
  const [i, setI] = useState(0);
  const t = TENANTS[i];
  return (
    <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12">
      <div>
        <div role="radiogroup" aria-label="Organisation" className="flex gap-3">
          {TENANTS.map((x, idx) => (
            <button
              key={x.key}
              role="radio"
              aria-checked={idx === i}
              onClick={() => setI(idx)}
              className={cx(
                'flex flex-1 items-center gap-3 rounded-[8px] border px-4 py-3 text-left transition-[border-color,box-shadow,background-color] duration-300',
                idx === i ? 'border-transparent bg-surface shadow-[0_0_0_2px_var(--sw)]' : 'border-line bg-surface/60 hover:bg-surface',
              )}
              style={{ '--sw': x.color } as CSSProperties}
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[6px] text-[12px] font-semibold text-white" style={{ background: x.color }}>
                {x.mark}
              </span>
              <span>
                <span className="block font-semibold">{x.name}</span>
                <span className="block text-[12.5px] text-muted">{x.policy} approval</span>
              </span>
            </button>
          ))}
        </div>
        <dl className="mt-6 divide-y divide-line border-y border-line text-[15px]">
          <div className="flex justify-between gap-4 py-3">
            <dt className="text-muted">Data</dt>
            <dd className="text-right">Only {t.name}'s projects, people and decisions</dd>
          </div>
          <div className="flex justify-between gap-4 py-3">
            <dt className="text-muted">Approval policy</dt>
            <dd className="text-right">{t.policyText}</dd>
          </div>
          <div className="flex justify-between gap-4 py-3">
            <dt className="text-muted">Another organisation's link</dt>
            <dd className="text-right">Answered with "not found"</dd>
          </div>
        </dl>
        <p className="mt-5 text-[14px] text-muted">
          A new organisation is added with one command: <code className="rounded-[4px] bg-line-soft px-1.5 py-0.5 text-[13px] text-ink">npm run org:onboard</code>. No code is copied.
        </p>
      </div>

      <div className="stage rounded-[12px] p-4 sm:p-8">
        <div
          aria-hidden
          className="tenant-shell overflow-hidden rounded-[8px] border border-line bg-surface text-[13px] shadow-[0_24px_50px_-28px_rgba(13,34,54,0.55)]"
          style={{ '--tb': t.color } as CSSProperties}
        >
          <div className="grid grid-cols-[150px_minmax(0,1fr)]">
            <div className="border-r border-line">
              <div className="flex items-center gap-2 border-b border-line px-3 py-3">
                <span className="tenant-mark grid h-7 w-7 place-items-center rounded-[4px] text-[11px] font-semibold text-white">{t.mark}</span>
                <span className="font-semibold">{t.name}</span>
              </div>
              <ul className="space-y-0.5 p-2 text-[12.5px] text-muted">
                <li className="tenant-nav rounded-[4px] px-2 py-1.5 font-medium text-ink">Review queue</li>
                <li className="px-2 py-1.5">Approved changes</li>
                <li className="px-2 py-1.5">Alerts</li>
              </ul>
            </div>
            <div className="bg-paper p-4">
              <p className="text-[11.5px] text-muted">Projects / {t.project}</p>
              <p className="mt-1 text-[15px] font-semibold">Version 1 to version 2</p>
              <div className="mt-3 rounded-[6px] border border-line bg-surface p-3">
                <p className="font-medium">Entrance facade</p>
                <div className="mt-2 rounded-[4px] border border-line px-2.5 py-1.5 text-[12px] text-faint">Comment</div>
                <p key={t.key} className="fade-swap mt-1.5 text-[11.5px] text-muted">
                  {t.policy === 'strict' ? 'Required: Beta asks for a comment on every decision.' : 'Optional when approving. Required to reject.'}
                </p>
                <div className="mt-2.5 flex justify-end gap-1.5">
                  <span className="inline-flex h-7 items-center rounded-[4px] border border-line px-2.5 text-[12px]">Reject</span>
                  <span className="inline-flex h-7 items-center rounded-[4px] bg-approved px-3 text-[12px] font-medium text-white">Approve</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
