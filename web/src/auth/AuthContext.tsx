import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, tokenStore, UNAUTHORIZED_EVENT } from '../lib/api';
import type { Permission, Session } from '../lib/types';

interface AuthState {
  session: Session | null;
  loading: boolean;
  /** True after the user clicked Sign out: the login page then ignores the last visited page. */
  signedOut: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  /** UI convenience only: the API enforces every permission independently. */
  can: (permission: Permission) => boolean;
}

const AuthContext = createContext<AuthState | null>(null);
const DEFAULT_BRAND = '#1f4e79';

function applyBranding(session: Session | null) {
  const root = document.documentElement;
  root.style.setProperty('--color-brand', session?.organization.branding.primaryColor ?? DEFAULT_BRAND);
  document.title = session ? `Project Change Desk – ${session.organization.branding.displayName}` : 'Project Change Desk';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(() => Boolean(tokenStore.get()));
  const [signedOut, setSignedOut] = useState(false);

  const logout = useCallback(() => {
    tokenStore.clear();
    setSignedOut(true);
    setSession(null);
  }, []);

  // Restore an existing session on page load.
  useEffect(() => {
    if (!tokenStore.get()) return;
    api<Session>('/auth/me')
      .then(setSession)
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    window.addEventListener(UNAUTHORIZED_EVENT, logout);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, logout);
  }, [logout]);

  useEffect(() => applyBranding(session), [session]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api<{ token: string; session: Session }>('/auth/login', { method: 'POST', json: { email, password } });
    tokenStore.set(res.token);
    setSignedOut(false);
    setSession(res.session);
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      session,
      loading,
      signedOut,
      login,
      logout,
      can: (p) => Boolean(session?.user.permissions.includes(p)),
    }),
    [session, loading, signedOut, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
