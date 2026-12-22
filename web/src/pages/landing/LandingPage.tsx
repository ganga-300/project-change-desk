import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../../auth/AuthContext';
import { cx } from '../../components/ui';
import { FadeIn, RisingWords, useActiveBeat, usePinProgress } from './motion';
import { SiteDrawing } from './SiteDrawing';
import { Skyline } from './Skyline';

/*
 * Public page shown before sign-in: one continuous drawing on one blue ground, no section backgrounds.
 * Every example uses the assignment's own sample data (Cedar Heights versions 1 and 2).
 */

const REPO = 'https://github.com/ganga-300/project-change-desk';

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
    <div className="landing site">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:bg-white focus:px-3 focus:py-2 focus:text-[var(--bp-bg)]">
        Skip to content
      </a>

      <header className={cx('site-header', scrolled && 'is-scrolled')}>
        <div className="site-wrap flex h-[72px] items-center justify-between gap-6">
          <Link to="/" className="flex items-center gap-2.5 text-[17px] font-semibold tracking-[-0.01em]">
            <Delta />
            Project Change Desk
          </Link>
          <nav aria-label="Product" className="hidden items-center gap-9 text-[16px] md:flex">
            <a href="#how-it-works" className="site-link">How it works</a>
            <a href="#the-brief" className="site-link">The brief</a>
            <a href="#companies" className="site-link">Companies</a>
          </nav>
          <Link to={primary.to} className="site-button h-10 px-5 text-[15px]">
            {primary.label}
          </Link>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="outline-none">
        <Story primary={primary} />
        <Brief />
        <Ending primary={primary} />
      </main>

      <footer className="site-footer">
        <div className="site-wrap flex flex-col gap-3 py-9 text-[15px] md:flex-row md:justify-between">
          <p>An assessment project. The companies, projects and people are fictional.</p>
          <a href={REPO} className="site-link self-start">
            Source on GitHub
          </a>
        </div>
      </footer>
    </div>
  );
}

/** The revision delta from drawing sets, used as the product mark. */
function Delta() {
  return (
    <svg viewBox="0 0 22 20" width="22" height="20" aria-hidden className="shrink-0">
      <path d="M11 2.500 L20 18 H2 Z" fill="none" stroke="var(--bp-mark)" strokeWidth="2.4" strokeLinejoin="round" />
    </svg>
  );
}

/* ---------------------------------------------- The building tells the story */

const CHANGES = [
  { field: 'Entrance facade', was: 'limestone', now: 'terracotta' },
  { field: 'Clubhouse area', was: '1,200 sqm', now: '1,350 sqm' },
  { field: 'Sales gallery opening', was: '15 March', now: '22 March' },
];

function Story({ primary }: { primary: { to: string; label: string } }) {
  const { ref, active } = useActiveBeat<HTMLDivElement>();
  return (
    <div ref={ref} className="story site-wrap">
      <section className="story-hero">
        <h1 className="site-display">
          <RisingWords text="Catch the change before it goes to print." />
        </h1>
        <p className="hero-late mt-7 max-w-[31em] text-[18px] leading-[1.5] text-[var(--bp-muted)] md:text-[20px]">
          When a project brief is revised, Project Change Desk finds what is different and tells your teams once a reviewer has approved it.
        </p>
        <div className="hero-late mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
          <Link to={primary.to} className="site-button h-14 px-8 text-[17px]">
            {primary.label}
          </Link>
          <a href="#how-it-works" className="site-link is-underlined text-[17px]">
            See how it works
          </a>
        </div>
      </section>

      <div className="story-stage">
        <SiteDrawing step={active} />
      </div>

      <div id="how-it-works" className="story-beats">
        <Beat title="A new version arrives" on={active === 1}>
          Design uploads the revised brief for Cedar Heights. It is laid over the last approved version, and nothing is overwritten.
        </Beat>
        <Beat title="Every difference is marked" on={active === 2}>
          <ol className="mt-1">
            {CHANGES.map((c, i) => (
              <li key={c.field} className="flex items-baseline gap-4 py-2.5">
                <span aria-hidden className="w-4 text-[var(--bp-mark)]">{i + 1}</span>
                <span>
                  <span className="block text-white">{c.field}</span>
                  <span className="sr-only">changed from </span>
                  <s className="decoration-1">{c.was}</s>
                  <span className="sr-only"> to </span>
                  <span aria-hidden className="inline-block w-4" />
                  <span className="text-[var(--bp-mark)]">{c.now}</span>
                </span>
              </li>
            ))}
          </ol>
        </Beat>
        <Beat title="A person decides" on={active === 3}>
          The reviewer approves or rejects each change, with a comment for the record. Until then, no other team is alerted.
        </Beat>
        <Beat title="Then everyone knows" on={active === 4}>
          Design, Marketing and Sales are alerted. Any brochure, sales deck or web page listed with the old fact is marked for an update.
        </Beat>
      </div>
    </div>
  );
}

function Beat({ title, on, children }: { title: string; on: boolean; children: ReactNode }) {
  return (
    <section data-beat className={cx('beat', on && 'is-on')}>
      <h2 className="site-heading">{title}</h2>
      <div className="mt-5 max-w-[27em] text-[18px] leading-[1.5] text-[var(--bp-muted)] md:text-[20px]">{children}</div>
    </section>
  );
}

/* ---------------------------------------------- The brief rewrites itself */

function Brief() {
  const { ref, progress } = usePinProgress<HTMLElement>();
  const done = [0.2, 0.4, 0.6].filter((p) => progress > p).length;
  const swap = (i: number, was: string, now: string) => (
    <span className={cx('swap', done > i && 'is-swapped')}>
      <s>{was}</s>
      <span className="swap-gap"> </span>
      <span className="whitespace-nowrap">
        <span className="swap-now">
          <span>{now}</span>
        </span>
        .
      </span>
    </span>
  );
  return (
    <section id="the-brief" ref={ref} aria-labelledby="brief-title" className="brief">
      <div className="brief-pin site-wrap">
        <h2 id="brief-title" className="text-[20px] !font-medium !tracking-[-0.01em] text-white md:text-[24px]">
          This is the whole brief. Would you have spotted all three?
        </h2>
        <p className="brief-text">
          Project: Cedar Heights. Entrance facade: {swap(0, 'limestone', 'terracotta')} Clubhouse area: {swap(1, '1,200 sqm', '1,350 sqm')} Sales gallery
          opening: {swap(2, '15 March 2027', '22 March 2027')} Apartment mix: 2 and 3 BHK.
        </p>
        <p className={cx('brief-note', progress > 0.72 && 'is-visible')}>
          Every change is quoted word for word from both versions. The server checks each quote against the stored files and warns the reviewer if one is missing.
        </p>
      </div>
    </section>
  );
}

/* ---------------------------------------------- Pull back to the skyline */

function Ending({ primary }: { primary: { to: string; label: string } }) {
  return (
    <div className="ending">
      <section id="companies" aria-labelledby="companies-title" className="site-wrap scroll-mt-28">
        <h2 id="companies-title" className="site-display max-w-[12em]">
          <RisingWords text="One company or many, each with its own desk." />
        </h2>
        <FadeIn className="mt-7 max-w-[31em] text-[18px] leading-[1.5] text-[var(--bp-muted)] md:text-[20px]">
          Every company has its own projects, people, colours and approval rules. None can see another’s.
        </FadeIn>
        <FadeIn className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
          <Link to={primary.to} className="site-button h-14 px-8 text-[17px]">
            {primary.label}
          </Link>
          {primary.to === '/login' && <p className="max-w-[24em] text-[16px] text-[var(--bp-muted)]">Use a demo account to follow Cedar Heights from upload to alert.</p>}
        </FadeIn>
      </section>
      <Skyline />
    </div>
  );
}
