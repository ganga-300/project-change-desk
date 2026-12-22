import { ArrowUpRight, CircleCheck, MessageSquare } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { Async, ChangeDiff, DepartmentChips, IconTile, selectClass, When } from '../components/app';
import { CertaintyBadge } from '../components/ChangeBits';
import { Button, EmptyState, PageHeader } from '../components/ui';
import { departmentLabel } from '../lib/format';
import type { Department, FeedItem, ProjectListItem } from '../lib/types';
import { useApi } from '../lib/useApi';

export function FeedPage() {
  const { can } = useAuth();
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
  const filtered = Boolean(projectId || department);
  const clear = () => {
    setProjectId('');
    setDepartment('');
  };

  return (
    <>
      <PageHeader
        title="Approved changes"
        description="Safe to use in your work. Pending and rejected changes never appear here."
        actions={
          <>
            <select aria-label="Project" className={selectClass} value={projectId} onChange={(e) => setProjectId(e.target.value)}>
              <option value="">All projects</option>
              {projects.data?.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <select aria-label="Department" className={selectClass} value={department} onChange={(e) => setDepartment(e.target.value)}>
              <option value="">All departments</option>
              {Object.entries(departmentLabel).map(([d, label]) => (
                <option key={d} value={d as Department}>
                  {label}
                </option>
              ))}
            </select>
          </>
        }
      />
      <div className="panel overflow-hidden">
        <Async
          state={feed}
          label="Loading approved changes"
          empty={(f) =>
            !f.length && (
              <EmptyState icon={CircleCheck} title={filtered ? 'No approved changes match these filters' : 'No approved changes yet'} action={filtered && <Button onClick={clear}>Clear filters</Button>}>
                {!filtered && 'Changes appear here once a reviewer approves them.'}
              </EmptyState>
            )
          }
        >
          {(list) => (
            <ul className="divide-y divide-line-soft">
              {list.map((f) => {
                const decision = f.decisions[0];
                return (
                  <li key={f.id} className="flex items-start gap-3 px-5 py-5">
                    <span className="hidden sm:block">
                      <IconTile icon={CircleCheck} tone="approved" />
                    </span>
                    <div className="grid min-w-0 flex-1 gap-x-8 gap-y-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,300px)]">
                      <div className="min-w-0">
                        <p className="text-[15px] font-semibold">{f.field}</p>
                        <p className="mt-0.5 mb-2.5 text-[12px] text-muted">
                          {f.project.name}, version {f.comparison.targetVersion.versionNumber}. Approved{decision ? ` by ${decision.reviewer.name}` : ''} <When iso={f.decidedAt} />
                        </p>
                        <ChangeDiff oldValue={f.oldValue} newValue={f.newValue} />
                        {decision?.comment && (
                          <p className="mt-2.5 flex items-start gap-1.5 text-[13px] text-muted">
                            <MessageSquare aria-hidden size={14} className="mt-[3px] shrink-0" /> {decision.comment}
                          </p>
                        )}
                        <p className="mt-2.5 flex flex-wrap items-center gap-2">
                          <DepartmentChips departments={f.departments} />
                          {f.certainty === 'INFERRED' && <CertaintyBadge certainty={f.certainty} rationale={f.rationale} />}
                          {can('review:read') && (
                            <Link to={`/comparisons/${f.comparison.id}`} className="inline-flex items-center gap-0.5 text-[12px] font-medium text-brand hover:underline">
                              See evidence <ArrowUpRight aria-hidden size={13} />
                            </Link>
                          )}
                        </p>
                      </div>
                      <div className="rounded-lg bg-paper px-4 py-3 text-[13px]">
                        <p className="font-medium">What to do</p>
                        <p className="mt-0.5 text-muted">{f.suggestedAction}</p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Async>
      </div>
    </>
  );
}
