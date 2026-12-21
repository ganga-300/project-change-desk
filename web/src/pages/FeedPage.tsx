import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { CertaintyBadge, ChangeValue, DepartmentList } from '../components/ChangeBits';
import { EmptyState, ErrorBlock, LoadingBlock, PageHeader } from '../components/ui';
import { departmentLabel, formatDateTime } from '../lib/format';
import type { Department, FeedItem, ProjectListItem } from '../lib/types';
import { useApi } from '../lib/useApi';

const DEPARTMENTS: Department[] = ['DESIGN', 'MARKETING', 'SALES'];
const selectClass = 'h-8 rounded-[var(--radius-md)] border border-line bg-surface px-2 text-[13px]';

export function FeedPage() {
  const [params] = useSearchParams();
  const [projectId, setProjectId] = useState(params.get('projectId') ?? '');
  const [department, setDepartment] = useState('');
  const query = useMemo(() => {
    const p = new URLSearchParams();
    if (projectId) p.set('projectId', projectId);
    if (department) p.set('department', department);
    const s = p.toString();
    return s ? `/feed?${s}` : '/feed';
  }, [projectId, department]);
  const feed = useApi<FeedItem[]>(query);
  const projects = useApi<ProjectListItem[]>('/projects');

  return (
    <>
      <PageHeader
        title="Approved changes"
        description="Changes a reviewer has approved. Pending and rejected changes never appear here."
        actions={
          <>
            <label className="sr-only" htmlFor="feed-project">
              Project
            </label>
            <select id="feed-project" className={selectClass} value={projectId} onChange={(e) => setProjectId(e.target.value)}>
              <option value="">All projects</option>
              {projects.data?.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <label className="sr-only" htmlFor="feed-dept">
              Department
            </label>
            <select id="feed-dept" className={selectClass} value={department} onChange={(e) => setDepartment(e.target.value)}>
              <option value="">All departments</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {departmentLabel[d]}
                </option>
              ))}
            </select>
          </>
        }
      />

      {feed.loading && !feed.data ? (
        <LoadingBlock label="Loading approved changes" />
      ) : feed.error ? (
        <ErrorBlock error={feed.error} onRetry={feed.reload} />
      ) : !feed.data?.length ? (
        <EmptyState title={projectId || department ? 'No approved changes match these filters' : 'No approved changes yet'}>
          Changes appear here once a reviewer approves them.
        </EmptyState>
      ) : (
        <div className="panel overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Approved</th>
                <th>Project</th>
                <th>Change</th>
                <th>Affects</th>
                <th>Suggested action</th>
              </tr>
            </thead>
            <tbody>
              {feed.data.map((f) => {
                const decision = f.decisions[0];
                return (
                  <tr key={f.id}>
                    <td className="whitespace-nowrap text-muted">
                      {formatDateTime(f.decidedAt)}
                      {decision && <span className="block text-[12px]">{decision.reviewer.name}</span>}
                    </td>
                    <td>
                      {f.project.name}
                      <span className="block text-[12px] text-muted">
                        Version {f.comparison.baseVersion.versionNumber} to {f.comparison.targetVersion.versionNumber}
                      </span>
                    </td>
                    <td className="min-w-[220px]">
                      <span className="font-medium">{f.field}</span>
                      <span className="block">
                        <ChangeValue oldValue={f.oldValue} newValue={f.newValue} />
                      </span>
                      <span className="mt-1 block">
                        <CertaintyBadge certainty={f.certainty} rationale={f.rationale} />
                      </span>
                      {decision?.comment && <span className="mt-1 block text-[12px] text-muted">Reviewer: “{decision.comment}”</span>}
                    </td>
                    <td>
                      <DepartmentList departments={f.departments} />
                    </td>
                    <td className="max-w-[300px] text-[13px]">{f.suggestedAction}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
