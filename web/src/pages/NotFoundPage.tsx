import { Link } from 'react-router';
import { EmptyState } from '../components/ui';

export function NotFoundPage() {
  return (
    <EmptyState
      title="Page not found"
      action={
        <Link to="/projects" className="text-[13px] font-medium text-brand hover:underline">
          Go to projects
        </Link>
      }
    >
      The address may be wrong, or the page belongs to another organisation.
    </EmptyState>
  );
}
