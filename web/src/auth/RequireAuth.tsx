import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { Spinner } from '../components/ui';
import { useAuth } from './AuthContext';

export function RequireAuth({ children }: { children: ReactNode }) {
  const { session, loading, signedOut } = useAuth();
  const location = useLocation();
  if (loading) {
    return (
      <div className="grid h-full place-items-center text-muted">
        <Spinner size={20} />
      </div>
    );
  }
  // Remember the page only when the session expired, not after an explicit sign-out.
  if (!session) return <Navigate to="/login" replace state={signedOut ? null : { from: location.pathname }} />;
  return <>{children}</>;
}
