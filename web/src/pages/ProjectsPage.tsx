import { FileText, FolderKanban, Layers } from 'lucide-react';
import { Link } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { Async, IconTile, When } from '../components/app';
import { VersionStatusBadge } from '../components/StatusBadges';
import { Badge, EmptyState, PageHeader } from '../components/ui';
import type { ProjectListItem } from '../lib/types';
import { useApi } from '../lib/useApi';

export function ProjectsPage() {
  const { session } = useAuth();
  const projects = useApi<ProjectListItem[]>('/projects');

  return (
    <>
      <PageHeader title="Projects" description={`Project briefs for ${session?.organization.branding.displayName}. The current version is the latest approved one.`} />
      <Async
        state={projects}
        label="Loading projects"
        empty={(p) =>
          !p.length && (
            <div className="panel">
              <EmptyState icon={FolderKanban} title="No projects yet">
                Projects are created when an organisation is set up.
              </EmptyState>
            </div>
          )
        }
      >
        {(list) => (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((p) => (
              <li key={p.id}>
                <Link to={`/projects/${p.id}`} className="panel app-link flex h-full flex-col p-5">
                  <span className="flex items-start gap-3">
                    <IconTile icon={FolderKanban} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[16px] font-semibold">{p.name}</span>
                      <span className="block text-[13px] text-muted">{p.code}</span>
                    </span>
                    {p.pendingChangeCount > 0 && <Badge tone="pending">{p.pendingChangeCount} awaiting</Badge>}
                  </span>
                  <span className="mt-5 flex flex-1 flex-wrap items-center gap-2 text-[13px]">
                    <FileText aria-hidden size={15} className="text-muted" />
                    {p.currentVersion ? (
                      <>
                        Version {p.currentVersion.versionNumber} <VersionStatusBadge status={p.currentVersion.status} />
                      </>
                    ) : (
                      <span className="text-muted">No brief uploaded yet</span>
                    )}
                  </span>
                  <span className="mt-4 flex items-center justify-between gap-3 border-t border-line-soft pt-3 text-[12px] text-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <Layers aria-hidden size={14} /> {p.versionCount} {p.versionCount === 1 ? 'version' : 'versions'}
                    </span>
                    {p.currentVersion && (
                      <span>
                        Uploaded <When iso={p.currentVersion.uploadedAt} />
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Async>
    </>
  );
}
