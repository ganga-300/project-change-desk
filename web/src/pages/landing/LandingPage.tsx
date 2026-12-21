import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../../auth/AuthContext';
import { ChangeValue } from '../../components/ChangeBits';
import { cx } from '../../components/ui';
import { ElevationDrawing } from './ElevationDrawing';
import { EvidenceDemo } from './EvidenceDemo';
import { Reveal } from './motion';
import { ProductWindow } from './ProductWindow';
import { RolesTabs, TenantDemo } from './Showcase';
import { Workflow } from './Workflow';

/*
 * Public product page shown before sign-in. Every example uses the assignment's own sample data
 * (Cedar Heights V1 and V2), so what a visitor sees here is what the app really does.
 */

const NAV = [
  { id: 'how-it-works', label: 'How it works' },
  { id: 'evidence', label: 'Evidence' },
  { id: 'roles', label: 'Roles' },
  { id: 'organisations', label: 'Organisations' },
];

export function LandingPage() {
  const { session } = useAuth();
  const primary = session ? { to: '/dashboard', label: 'Open dashboard' } : { to: '/login', label: 'Sign in' };
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="landing min-h-full bg-surface text-[16px] leading-relaxed">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:rounded-[4px] focus:bg-surface focus:px-3 focus:py-2">
        Skip to content
      </a>

      <header className={cx('site-header fixed inset-x-0 top-0 z-50', scrolled && 'is-solid')}>
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-6 px-5 md:px-8">
          <Link to="/" className="flex items-center gap-2.5 text-[15px] font-semibold">
            <ProductMark />
            Project Change Desk
          </Link>
          <nav aria-label="Product" className="hidden items-center gap-7 text-[14px] lg:flex">
            {NAV.map((s) => (
              <a key={s.id} href={`#${s.id}`} className="nav-link">
                {s.label}
              </a>
            ))}
          </nav>
          <Link to={primary.to} className="header-cta h-9 px-4 text-[14px]">
            {primary.label}
          </Link>
        </div>
      </header>

      <main id="main">
        <Hero primary={primary} />
        <Problem />
        <Section id="how-it-works" title="From upload to alert, in four steps" intro="Four people, four steps. The server checks each person's role at every step.">
          <Workflow />
        </Section>
        <Section
          id="evidence"
          tone="paper"
          title="Every change comes with its evidence"
          intro="The AI must quote the exact sentence from both versions. The server then searches the stored documents for those quotes, so a change the model made up is flagged before anyone approves it. Pick a change to see its quotes."
        >
          <EvidenceDemo />
        </Section>
        <Section id="roles" title="Each role sees what it needs" intro="Designers upload, reviewers decide, Marketing and Sales act on what is approved.">
          <RolesTabs />
        </Section>
        <Section
          id="organisations"
          tone="paper"
          title="One product, separate organisations"
          intro="Each organisation has its own projects, people, branding and approval policy. Switch between Alpha and Beta to see the same product configured twice."
        >
          <TenantDemo />
        </Section>
        <FinalCall primary={primary} />
      </main>

      <footer className="bg-[var(--bp-bg)] text-[var(--bp-ink)]">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-4 border-t border-[var(--bp-line)] px-5 py-8 text-[13px] md:flex-row md:items-center md:justify-between md:px-8">
          <div className="flex items-center gap-2.5 font-medium text-white">
            <ProductMark />
            Project Change Desk
          </div>
          <p className="text-[var(--bp-muted)]">A practical assessment project. All organisations, projects and people shown are fictional.</p>
          <a href="https://github.com/ganga-300/project-change-desk" className="text-[var(--bp-muted)] underline-offset-4 hover:text-white hover:underline">
            Source on GitHub
          </a>
        </div>
      </footer>
    </div>
  );
}

/** The revision delta from drawing sets, used as the product mark. */
function ProductMark() {
  return (
    <svg viewBox="0 0 28 28" width="28" height="28" aria-hidden className="product-mark shrink-0">
      <rect width="28" height="28" rx="6" className="product-mark-bg" />
      <path d="M14 7.5 L21.5 20 H6.5 Z" fill="none" stroke="#f2b33d" strokeWidth="2.2" strokeLinejoin="round" />
    </svg>
  );
}

function Section({ id, title, intro, children, tone = 'surface' }: { id: string; title: string; intro: ReactNode; children: ReactNode; tone?: 'surface' | 'paper' }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={cx('scroll-mt-16', tone === 'paper' ? 'bg-paper' : 'bg-surface')}>
      <div className="mx-auto max-w-[1200px] px-5 py-20 md:px-8 md:py-28">
        <Reveal className="max-w-[680px]">
          <h2 id={`${id}-title`} className="text-[32px] leading-[1.12] tracking-[-0.02em] md:text-[42px]">
            {title}
          </h2>
          <p className="mt-4 text-[17px] text-muted">{intro}</p>
        </Reveal>
        <Reveal delay={120} className="mt-12 md:mt-14">
          {children}
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ Hero */

function Hero({ primary }: { primary: { to: string; label: string } }) {
  return (
    <section className="blueprint relative overflow-hidden pt-16 text-white">
      <div className="mx-auto grid max-w-[1200px] grid-cols-[minmax(0,1fr)] items-center gap-10 px-5 pt-14 pb-40 md:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-6 lg:pt-20 lg:pb-52">
        <div className="hero-copy">
          <p className="inline-flex items-center gap-2 rounded-full border border-[var(--bp-line-strong)] px-3 py-1 text-[13px] text-[var(--bp-muted)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--bp-mark)]" />
            For real-estate developers with more than one company
          </p>
          <h1 className="mt-6 text-[42px] leading-[1.04] tracking-[-0.03em] md:text-[60px]">Brief revisions, reviewed before they reach sales.</h1>
          <p className="mt-6 max-w-[33em] text-[18px] leading-relaxed text-[var(--bp-muted)]">
            Upload a new version of a project brief. Project Change Desk shows exactly what changed, with quotes from both versions, and tells Marketing
            and Sales only after a reviewer approves it.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link to={primary.to} className="btn-hero h-12 px-6 text-[15px]">
              {primary.label}
            </Link>
            <a href="#how-it-works" className="btn-hero-ghost h-12 px-6 text-[15px]">
              See how it works
            </a>
          </div>
        </div>

        <div className="relative">
          <ElevationDrawing className="relative z-0 block h-auto w-full" />
          <div className="float-card float-card-a absolute top-[2%] left-0 hidden w-[230px] sm:left-[-4%] sm:block">
            <p className="text-[12px] text-muted">Version 1 to version 2</p>
            <p className="mt-0.5 font-semibold">3 changes found</p>
            <p className="mt-1.5 text-[13px]">
              <ChangeValue oldValue="limestone" newValue="terracotta" />
            </p>
          </div>
          <div className="float-card float-card-b absolute right-0 bottom-[-4%] w-[260px] sm:right-[-2%]">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-approved text-white">
                <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden>
                  <path d="M3.5 8.5 L6.5 11.5 L12.5 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <span>
                <span className="block font-semibold">Entrance facade approved</span>
                <span className="block text-[12.5px] text-muted">Marketing and Sales alerted</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- Problem */

function Problem() {
  const cards = [
    { field: 'Entrance facade', old: 'limestone', next: 'terracotta', risk: 'Brochures go to print with last month’s renders.' },
    { field: 'Clubhouse area', old: '1,200 sqm', next: '1,350 sqm', risk: 'Listings quote the wrong amenity size to buyers.' },
    { field: 'Sales gallery opening', old: '15 March 2027', next: '22 March 2027', risk: 'Launch invitations go out for the wrong date.' },
  ];
  return (
    <section className="relative flow-root bg-paper">
      <div className="mx-auto max-w-[1200px] px-5 md:px-8">
        <Reveal className="relative z-10 -mt-32 md:-mt-40">
          <ProductWindow />
        </Reveal>
      </div>
      <div className="mx-auto max-w-[1200px] px-5 py-20 md:px-8 md:py-28">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-16">
          <Reveal>
            <h2 className="text-[32px] leading-[1.12] tracking-[-0.02em] md:text-[42px]">A changed brief is easy to miss</h2>
            <p className="mt-4 text-[17px] text-muted">
              Design saves a new version. Nobody reads both side by side, and the teams who print brochures and brief buyers find out last. These are the
              three changes in the sample Cedar Heights brief.
            </p>
          </Reveal>
          <ul className="grid gap-3">
            {cards.map((c, i) => (
              <Reveal as="li" key={c.field} delay={i * 110} className="risk-card grid gap-2 rounded-[10px] border border-line bg-surface p-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:gap-6">
                <div>
                  <p className="font-semibold">{c.field}</p>
                  <p className="mt-1">
                    <ChangeValue oldValue={c.old} newValue={c.next} />
                  </p>
                </div>
                <p className="text-[15px] text-muted sm:border-l sm:border-line sm:pl-6">
                  <span className="mb-0.5 block text-[12.5px] font-medium text-rejected">If it is missed</span>
                  {c.risk}
                </p>
              </Reveal>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ Final call */

function FinalCall({ primary }: { primary: { to: string; label: string } }) {
  return (
    <section className="blueprint relative overflow-hidden text-white">
      <div className="mx-auto grid max-w-[1200px] items-center gap-8 px-5 py-20 md:px-8 md:py-24 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <Reveal>
          <h2 className="text-[32px] leading-[1.12] tracking-[-0.02em] md:text-[42px]">Try the workflow with the demo accounts</h2>
          <p className="mt-4 max-w-[36em] text-[17px] text-[var(--bp-muted)]">
            Sign in as the Alpha designer and upload version 2 of Cedar Heights. Then sign in as the reviewer to decide each change, and as Marketing to
            see the alerts arrive.
          </p>
        </Reveal>
        <Reveal delay={120} className="flex flex-wrap gap-3 lg:justify-end">
          <Link to={primary.to} className="btn-hero h-12 px-6 text-[15px]">
            {primary.label}
          </Link>
          <a href="https://github.com/ganga-300/project-change-desk" className="btn-hero-ghost h-12 px-6 text-[15px]">
            Read the source
          </a>
        </Reveal>
      </div>
    </section>
  );
}
