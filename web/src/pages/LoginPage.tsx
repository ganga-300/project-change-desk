import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { Button, Field, TextInput } from '../components/ui';
import { ApiError } from '../lib/api';
import { SiteDrawing } from './landing/SiteDrawing';

// Synthetic accounts from the assignment brief. Passwords are shared separately, never shown here.
const DEMO_ACCOUNTS = [
  { email: 'designer@alpha.example', role: 'Designer', org: 'Alpha' },
  { email: 'reviewer@alpha.example', role: 'Reviewer', org: 'Alpha' },
  { email: 'marketing@alpha.example', role: 'Marketing', org: 'Alpha' },
  { email: 'reviewer@beta.example', role: 'Reviewer', org: 'Beta' },
];

export function LoginPage() {
  const { session, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const from = (location.state as { from?: string } | null)?.from ?? '/dashboard';
  if (session) return <Navigate to={from} replace />;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      e.currentTarget.querySelector<HTMLInputElement>(email.trim() ? '[name=password]' : '[name=email]')?.focus();
      return;
    }
    setBusy(true);
    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Sign-in failed. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-surface lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      {/* Brand panel: the building from the landing page, with everyone informed. */}
      <aside className="landing sticky top-0 hidden h-screen flex-col overflow-hidden bg-[var(--bp-bg)] p-10 pb-0 text-[var(--bp-ink)] lg:flex xl:p-14 xl:pb-0">
        <Link to="/" className="flex items-center gap-2.5 text-[15px] font-semibold text-white">
          <Mark />
          Project Change Desk
        </Link>
        <div className="mt-[7vh] max-w-[480px]">
          <h2 className="text-[40px] leading-[1.07] !font-medium !tracking-[-0.033em] text-balance text-white">Catch the change before it goes to print.</h2>
          <p className="mt-4 text-[17px] leading-normal text-[var(--bp-muted)]">
            Every change comes with quotes from both versions. Marketing and Sales hear about it only after a reviewer approves.
          </p>
        </div>
        <div className="mt-8 min-h-0 flex-1">
          <Building />
        </div>
      </aside>

      {/* Sign-in panel */}
      <main className="flex flex-col px-6 py-8 sm:px-10">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 text-[14px] font-semibold lg:invisible">
            <Mark dark />
            Project Change Desk
          </Link>
          <Link to="/" className="text-[13px] text-muted underline-offset-4 hover:text-ink hover:underline">
            Product overview
          </Link>
        </div>

        <div className="mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center py-10">
          <h1 className="text-[26px] font-semibold tracking-[-0.01em]">Sign in</h1>
          <p className="mt-1.5 text-[14px] text-muted">Use the account your organisation gave you.</p>

          <form onSubmit={onSubmit} noValidate className="mt-7 flex flex-col gap-4">
            <Field label="Email">
              <TextInput type="email" name="email" spellCheck={false} autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus={window.matchMedia('(min-width: 1024px)').matches} className="h-10" />
            </Field>
            <Field label="Password">
              <TextInput type="password" name="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="h-10" />
            </Field>
            {error && (
              <p role="alert" className="text-[13px] text-rejected">
                {error}
              </p>
            )}
            <Button type="submit" variant="primary" busy={busy} className="mt-1 h-10 text-[14px]">
              Sign in
            </Button>
          </form>

          <div className="mt-9 border-t border-line pt-6">
            <p className="text-[13px] font-medium">Evaluating the demo?</p>
            <p className="mt-0.5 text-[12.5px] text-muted">Pick a role to fill in its email. The password was shared with you separately.</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((a) => {
                const active = email === a.email;
                return (
                  <button
                    key={a.email}
                    type="button"
                    onClick={() => setEmail(a.email)}
                    aria-pressed={active}
                    className={`rounded-[var(--radius-md)] border px-3 py-2 text-left transition-colors ${
                      active ? 'border-brand bg-paper ring-1 ring-brand' : 'border-line hover:border-faint hover:bg-paper'
                    }`}
                  >
                    <span className="block text-[13px] font-medium">{a.role}</span>
                    <span className="block text-[12px] text-muted">{a.org}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <p className="text-center text-[12px] text-muted">Fictional organisations and data, for evaluation only.</p>
      </main>
    </div>
  );
}

/** The building draws itself first, then its windows light up. */
function Building() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const timer = setTimeout(() => setStep(4), 1200);
    return () => clearTimeout(timer);
  }, []);
  return <SiteDrawing step={step} />;
}

function Mark({ dark = false }: { dark?: boolean }) {
  return (
    <svg viewBox="0 0 28 28" width="28" height="28" aria-hidden className="shrink-0">
      <rect width="28" height="28" rx="6" fill={dark ? '#0f2c47' : 'rgba(255,255,255,0.08)'} />
      <path d="M14 7.5 L21.5 20 H6.5 Z" fill="none" stroke="#f2b33d" strokeWidth="2.2" strokeLinejoin="round" />
    </svg>
  );
}
