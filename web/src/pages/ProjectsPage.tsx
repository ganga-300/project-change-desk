import { useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { VersionStatusBadge } from '../components/StatusBadges';
import { Badge, EmptyState, ErrorBlock, LoadingBlock, PageHeader } from '../components/ui';
import { formatDateTime } from '../lib/format';
import type { ProjectListItem } from '../lib/types';
import { useApi } from '../lib/useApi';

export function ProjectsPage() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const { data, error, loading, reload } = useApi<ProjectListItem[]>('/projects');

  return (
    <>
      <PageHeader
        title="Projects"
        description={`Project briefs for ${session?.organization.branding.displayName}. The current version is the latest approved brief.`}
      />
      {loading && !data ? (
        <LoadingBlock label="Loading projects" />
      ) : error ? (
        <ErrorBlock error={error} onRetry={reload} />
      ) : !data?.length ? (
        <EmptyState title="No projects yet">Projects are created when an organisation is onboarded.</EmptyState>
      ) : (
        <div className="panel overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Project</th>
                <th>Current version</th>
                <th>Uploaded</th>
                <th className="text-right">Versions</th>
                <th>Review</th>
              </tr>
            </thead>
            <tbody>
              {data.map((p) => (
                <tr
                  key={p.id}
                  className="is-link cursor-pointer"
                  onClick={() => navigate(`/projects/${p.id}`)}
                >
                  <td>
                    <a
                      href={`/projects/${p.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(`/projects/${p.id}`);
                      }}
                      className="font-medium hover:underline"
                    >
                      {p.name}
                    </a>
                    <span className="block text-[12px] text-muted">{p.code}</span>
                  </td>
                  <td>
                    {p.currentVersion ? (
                      <span className="flex items-center gap-2">
                        Version {p.currentVersion.versionNumber}
                        <VersionStatusBadge status={p.currentVersion.status} />
                      </span>
                    ) : (
                      <span className="text-muted">No brief uploaded</span>
                    )}
                  </td>
                  <td className="text-muted">
                    {p.currentVersion ? (
                      <>
                        {formatDateTime(p.currentVersion.uploadedAt)}
                        <span className="block text-[12px]">{p.currentVersion.uploadedBy?.name ?? 'Seed import'}</span>
                      </>
                    ) : (
                      'Not yet'
                    )}
                  </td>
                  <td className="text-right">{p.versionCount}</td>
                  <td>
                    {p.pendingChangeCount > 0 ? (
                      <Badge tone="pending">{p.pendingChangeCount} awaiting decision</Badge>
                    ) : (
                      <span className="text-muted">Nothing pending</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
