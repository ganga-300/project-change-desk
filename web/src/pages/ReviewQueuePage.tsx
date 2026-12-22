import { ClipboardCheck, FileDiff, History, MessageSquare } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { Async, Avatar, ChangeDiff, DecisionProgress, IconTile, linkButton, Tabs, When } from '../components/app';
import { ComparisonStatusBadge } from '../components/StatusBadges';
import { Badge, EmptyState, PageHeader } from '../components/ui';
import type { HistoryItem, QueueItem } from '../lib/types';
import { useApi } from '../lib/useApi';

export function ReviewQueuePage() {
  const { can } = useAuth();
  const [tab, setTab] = useState<'waiting' | 'history'>('waiting');
  const queue = useApi<QueueItem[]>('/reviews/queue');
  const history = useApi<HistoryItem[]>('/reviews/history');

  return (
    <>
      <PageHeader
        title="Review queue"
        description="A new version becomes current only after its changes are reviewed."
        actions={
          <Tabs
            label="Show"
            value={tab}
            onChange={setTab}
            tabs={[
              { id: 'waiting', label: 'Waiting', count: queue.data?.length },
              { id: 'history', label: 'Decisions', count: history.data?.length },
            ]}
          />
        }
      />
      <div className="panel overflow-hidden">
        {tab === 'waiting' ? (
          <Async state={queue} label="Loading queue" empty={(q) => !q.length && <EmptyState icon={ClipboardCheck} title="Nothing to review">New versions appear here after a designer uploads them.</EmptyState>}>
            {(list) => (
              <ul className="divide-y divide-line-soft">
                {list.map((q) => (
                  <li key={q.id} className="grid items-center gap-x-6 gap-y-3 px-5 py-4 md:grid-cols-[minmax(0,1fr)_170px_auto]">
                    <div className="flex min-w-0 items-start gap-3">
                      <IconTile icon={FileDiff} tone={q.status === 'FAILED' ? 'rejected' : 'pending'} />
                      <div className="min-w-0">
                        <p className="font-medium">
                          {q.project.name}, version {q.baseVersion.versionNumber} to {q.targetVersion.versionNumber}
                        </p>
                        <p className="text-[12px] break-words text-muted">
                          {q.targetVersion.fileName}, {q.targetVersion.uploadedBy ? `from ${q.targetVersion.uploadedBy.name} ` : ''}
                          <When iso={q.targetVersion.uploadedAt} />
                        </p>
                        {(q.counts.inferred > 0 || q.counts.unverified > 0) && (
                          <p className="mt-1.5 flex flex-wrap gap-1.5">
                            {q.counts.inferred > 0 && <Badge tone="inferred">{q.counts.inferred} inferred</Badge>}
                            {q.counts.unverified > 0 && <Badge tone="rejected">{q.counts.unverified} to check manually</Badge>}
                          </p>
                        )}
                        {q.lastError && <p className="mt-1 text-[12px] text-rejected">{q.lastError}</p>}
                      </div>
                    </div>
                    {q.status === 'COMPLETED' && q.counts.total > 0 ? <DecisionProgress {...q.counts} /> : <span><ComparisonStatusBadge status={q.status} /></span>}
                    <Link to={`/comparisons/${q.id}`} className={can('change:review') ? linkButton.primary : linkButton.secondary}>
                      {can('change:review') ? 'Review' : 'View'}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Async>
        ) : (
          <Async state={history} label="Loading decisions" empty={(h) => !h.length && <EmptyState icon={History} title="No decisions yet">Every approval and rejection is kept here with its comment.</EmptyState>}>
            {(list) => (
              <ul className="divide-y divide-line-soft">
                {list.map((h) => (
                  <li key={h.id} className="flex items-start gap-3 px-5 py-4">
                    <Avatar name={h.reviewer.name} />
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <Link to={`/comparisons/${h.changeItem?.comparisonId ?? h.comparison?.id}`} className="font-medium hover:underline">
                          {h.changeItem?.field ?? `Version ${h.comparison?.targetVersion.versionNumber}, no changes found`}
                        </Link>
                        <Badge tone={h.decision === 'APPROVED' ? 'approved' : 'rejected'}>{h.decision === 'APPROVED' ? 'Approved' : 'Rejected'}</Badge>
                      </p>
                      <p className="mt-0.5 mb-2 text-[12px] text-muted">
                        {h.reviewer.name}, {(h.changeItem ?? h.comparison)?.project.name}, <When iso={h.createdAt} />
                      </p>
                      {h.changeItem && <ChangeDiff oldValue={h.changeItem.oldValue} newValue={h.changeItem.newValue} />}
                      {h.comment && (
                        <p className="mt-2 flex items-start gap-1.5 text-[13px] text-muted">
                          <MessageSquare aria-hidden size={14} className="mt-[3px] shrink-0" /> {h.comment}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Async>
        )}
      </div>
    </>
  );
}
