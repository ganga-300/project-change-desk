import { useEffect, useState, type ReactNode } from 'react';
import { ChangeValue } from '../../components/ChangeBits';
import { Badge, cx } from '../../components/ui';
import { prefersReducedMotion, useInView } from './motion';

const STEP_MS = 5200;

interface Step {
  who: string;
  title: string;
  text: string;
  screen: ReactNode;
}

const STEPS: Step[] = [
  {
    who: 'Designer',
    title: 'Upload the revised brief',
    text: 'TXT or text-based PDF. Every version is kept with its uploader and time. Nothing is overwritten.',
    screen: <UploadScreen />,
  },
  {
    who: 'AI, checked by the server',
    title: 'See exactly what changed',
    text: 'Old value, new value, a quote from each version, the teams affected and a suggested action.',
    screen: <CompareScreen />,
  },
  {
    who: 'Reviewer',
    title: 'Approve or reject each change',
    text: 'With a comment for the record. The revision becomes current only when every change is decided.',
    screen: <DecideScreen />,
  },
  {
    who: 'Marketing and Sales',
    title: 'The right teams are told',
    text: 'Approved changes reach the change feed, and every affected department gets an alert.',
    screen: <AlertScreen />,
  },
];

/** Auto-advancing walkthrough of the four steps. Pauses on hover or focus, and when motion is reduced. */
export function Workflow() {
  const { ref, inView } = useInView<HTMLDivElement>(0.3);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const auto = inView && !paused && !prefersReducedMotion();

  useEffect(() => {
    if (!auto) return;
    const id = window.setTimeout(() => setActive((a) => (a + 1) % STEPS.length), STEP_MS);
    return () => window.clearTimeout(id);
  }, [auto, active]);

  return (
    <div
      ref={ref}
      className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-10"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div role="tablist" aria-label="Workflow steps" aria-orientation="vertical" className="flex flex-col gap-2">
        {STEPS.map((s, i) => {
          const on = i === active;
          return (
            <button
              key={s.title}
              role="tab"
              id={`wf-tab-${i}`}
              aria-selected={on}
              aria-controls="wf-panel"
              onClick={() => setActive(i)}
              className={cx(
                'wf-step relative overflow-hidden rounded-[8px] border px-5 py-4 text-left transition-[background-color,border-color,box-shadow] duration-300',
                on ? 'border-line bg-surface shadow-[0_10px_30px_-18px_rgba(18,50,79,0.45)]' : 'border-transparent hover:bg-surface/70',
              )}
            >
              <span className="flex items-baseline gap-3">
                <span className={cx('text-[13px] font-semibold tabular-nums transition-colors', on ? 'text-brand' : 'text-faint')}>0{i + 1}</span>
                <span>
                  <span className={cx('block text-[17px] font-semibold leading-snug transition-colors', on ? 'text-ink' : 'text-muted')}>{s.title}</span>
                  <span className="mt-0.5 block text-[13px] font-medium text-faint">{s.who}</span>
                  <span className={cx('wf-detail block text-[14px] text-muted', on && 'is-open')}>
                    <span className="block overflow-hidden">
                      <span className="block pt-2">{s.text}</span>
                    </span>
                  </span>
                </span>
              </span>
              {on && <span key={`${active}-${auto}`} aria-hidden className={cx('wf-progress absolute bottom-0 left-0 h-[2px] bg-brand', auto ? 'is-running' : 'is-full')} />}
            </button>
          );
        })}
      </div>

      <div id="wf-panel" role="tabpanel" aria-labelledby={`wf-tab-${active}`} className="stage relative min-h-[360px] overflow-hidden rounded-[12px] p-4 sm:p-8">
        <div key={active} className="wf-screen relative mx-auto max-w-[520px]">
          {STEPS[active].screen}
        </div>
      </div>
    </div>
  );
}

function Screen({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div aria-hidden className="overflow-hidden rounded-[8px] border border-line bg-surface text-[13px] shadow-[0_24px_50px_-28px_rgba(13,34,54,0.55)]">
      <div className="flex items-center justify-between border-b border-line bg-paper px-4 py-2.5">
        <span className="font-medium">{title}</span>
        <span className="grid h-5 w-5 place-items-center rounded-[3px] bg-[#1f4e79] text-[9px] font-semibold text-white">AL</span>
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}

function UploadScreen() {
  return (
    <Screen title="Cedar Heights: upload a revision">
      <div className="rounded-[6px] border border-dashed border-[#1f4e79]/40 bg-[#f4f7fa] px-4 py-6 text-center">
        <p className="font-medium">alpha-project-a-v2.txt</p>
        <p className="text-[12px] text-muted">Plain text, 158 bytes</p>
        <div className="mx-auto mt-4 h-1.5 max-w-[260px] overflow-hidden rounded-full bg-line-soft">
          <div className="anim-fill h-full rounded-full bg-brand" />
        </div>
      </div>
      <div className="anim-in mt-3 flex items-center justify-between gap-3 rounded-[6px] border border-line px-3 py-2.5" style={{ animationDelay: '1.5s' }}>
        <span>
          <span className="block font-medium">Version 2 saved</span>
          <span className="block text-[12px] text-muted">Comparing with version 1, the current approved brief</span>
        </span>
        <Badge tone="pending">In review</Badge>
      </div>
    </Screen>
  );
}

function CompareScreen() {
  const rows = [
    ['Entrance facade', 'limestone', 'terracotta'],
    ['Clubhouse area', '1,200 sqm', '1,350 sqm'],
    ['Sales gallery opening', '15 March 2027', '22 March 2027'],
  ];
  return (
    <Screen title="Version 1 to version 2">
      <p className="anim-in text-[12px] text-muted">3 changes found. Every quote was found in both documents.</p>
      <ul className="mt-3 space-y-2">
        {rows.map(([f, o, n], i) => (
          <li key={f} className="anim-in flex items-start justify-between gap-3 rounded-[6px] border border-line px-3 py-2.5" style={{ animationDelay: `${0.35 + i * 0.35}s` }}>
            <span>
              <span className="block font-medium">{f}</span>
              <ChangeValue oldValue={o} newValue={n} />
            </span>
            <Badge tone="neutral">Stated in brief</Badge>
          </li>
        ))}
      </ul>
    </Screen>
  );
}

function DecideScreen() {
  return (
    <Screen title="Review: Clubhouse area">
      <ChangeValue oldValue="1,200 sqm" newValue="1,350 sqm" />
      <div className="mt-3 rounded-[4px] border border-[#1f4e79]/40 px-2.5 py-2">
        <span className="anim-type block overflow-hidden whitespace-nowrap">Confirmed with the architect.</span>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="anim-in text-[12px] text-muted" style={{ animationDelay: '2.1s' }}>
          Decided by Alpha Reviewer
        </span>
        <span className="relative inline-flex">
          <span className="anim-press inline-flex h-8 items-center rounded-[4px] bg-approved px-3.5 text-[12.5px] font-medium text-white">Approve</span>
        </span>
      </div>
      <div className="anim-in mt-3 flex items-center justify-between rounded-[6px] bg-approved-bg px-3 py-2 text-approved" style={{ animationDelay: '2.1s' }}>
        <span className="font-medium">Approved</span>
        <span className="text-[12px]">Version 2 becomes current after the last decision</span>
      </div>
    </Screen>
  );
}

function AlertScreen() {
  const alerts = [
    ['Facade material approved', 'Update brochure renders and the sales deck.'],
    ['Sales gallery date moved', 'Reschedule launch invitations to 22 March 2027.'],
  ];
  return (
    <Screen title="Alerts for Marketing">
      <ul className="space-y-2">
        {alerts.map(([t, b], i) => (
          <li key={t} className="anim-slide flex items-start gap-3 rounded-[6px] border border-line px-3 py-2.5" style={{ animationDelay: `${0.2 + i * 0.45}s` }}>
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-[1px] bg-brand" />
            <span>
              <span className="block font-medium">{t}</span>
              <span className="block text-[12px] text-muted">Cedar Heights. {b}</span>
            </span>
            <span className="ml-auto shrink-0 text-[11px] text-faint">now</span>
          </li>
        ))}
      </ul>
      <p className="anim-in mt-3 text-[12px] text-muted" style={{ animationDelay: '1.2s' }}>
        The rejected change never reaches this list.
      </p>
    </Screen>
  );
}
