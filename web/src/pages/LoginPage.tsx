import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { Button, Field, TextInput } from '../components/ui';
import { ApiError } from '../lib/api';

// Synthetic accounts from the assignment brief. Passwords are shared separately, never shown here.
const DEMO_ACCOUNTS = [
  { email: 'designer@alpha.example', name: 'Alpha Designer', org: 'Alpha', role: 'Uploads revisions' },
  { email: 'reviewer@alpha.example', name: 'Alpha Reviewer', org: 'Alpha', role: 'Approves or rejects changes' },
  { email: 'marketing@alpha.example', name: 'Alpha Marketing', org: 'Alpha', role: 'Sees approved changes and alerts' },
  { email: 'reviewer@beta.example', name: 'Beta Reviewer', org: 'Beta', role: 'Approves or rejects changes' },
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

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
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
    <div className="flex min-h-full flex-col items-center justify-center gap-4 px-4 py-10">
      <div className="w-full max-w-[880px]">
        <Link to="/" className="text-[13px] text-muted underline-offset-2 hover:text-ink hover:underline">
          Back to product overview
        </Link>
      </div>
      <div className="grid w-full max-w-[880px] overflow-hidden rounded-[var(--radius-md)] border border-line bg-surface md:grid-cols-[1fr_1.1fr]">
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4 p-7 md:p-9">
          <div>
            <h1 className="text-[22px]">Project Change Desk</h1>
            <p className="mt-1 text-[13px] text-muted">Sign in to review project brief revisions for your organisation.</p>
          </div>
          <Field label="Email">
            <TextInput type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
          </Field>
          <Field label="Password">
            <TextInput type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          {error && (
            <p role="alert" className="text-[13px] text-rejected">
              {error}
            </p>
          )}
          <Button type="submit" variant="primary" busy={busy} className="h-9">
            Sign in
          </Button>
        </form>

        <section aria-labelledby="demo-heading" className="border-t border-line bg-paper p-7 md:border-t-0 md:border-l md:p-9">
          <h2 id="demo-heading" className="text-[14px]">
            Demo accounts
          </h2>
          <p className="mt-1 text-[13px] text-muted">Select an account to fill in its email. The demo password is shared with you separately.</p>
          <ul className="mt-4 divide-y divide-line-soft rounded-[var(--radius-md)] border border-line bg-surface">
            {DEMO_ACCOUNTS.map((a) => (
              <li key={a.email}>
                <button
                  type="button"
                  onClick={() => setEmail(a.email)}
                  className={`flex w-full items-start justify-between gap-3 px-3 py-2.5 text-left hover:bg-paper ${email === a.email ? 'bg-paper' : ''}`}
                >
                  <span className="min-w-0">
                    <span className="block text-[13px] font-medium">{a.name}</span>
                    <span className="block truncate text-[12px] text-muted">{a.email}</span>
                  </span>
                  <span className="shrink-0 text-right text-[12px] text-muted">
                    <span className="block text-ink">{a.org}</span>
                    {a.role}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
