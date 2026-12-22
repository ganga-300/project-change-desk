import { SearchX } from 'lucide-react';
import { Link } from 'react-router';
import { linkButton } from '../components/app';
import { EmptyState } from '../components/ui';

export function NotFoundPage() {
  return (
    <div className="panel">
      <EmptyState
        icon={SearchX}
        title="Page not found"
        action={
          <Link to="/dashboard" className={linkButton.primary}>
            Go to overview
          </Link>
        }
      >
        The address may be wrong, or the page belongs to another organisation.
      </EmptyState>
    </div>
  );
}
