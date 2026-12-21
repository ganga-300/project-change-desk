import { Link } from 'react-router';
import { ChangeValue } from '../components/ChangeBits';
import { ComparisonStatusBadge } from '../components/StatusBadges';
import { Badge, EmptyState, ErrorBlock, LoadingBlock, PageHeader } from '../components/ui';
import { formatDateTime } from '../lib/format';
import type { HistoryItem, QueueItem } from '../lib/types';
import { useApi } from '../lib/useApi';

export function ReviewQueuePage() {
  const queue = useApi<QueueItem[]>('/reviews/queue');
  const history = useApi<HistoryItem[]>('/reviews/history');

  return (
    <>
      <PageHeader title="Review queue" description="Revisions waiting for a decision. A revision becomes current only after its changes are reviewed." />

      <section className="mb-8">
        {queue.loading && !queue.data ? (
          <LoadingBlock label="Loading queue" />
        ) : queue.error ? (
          <ErrorBlock error={queue.error} onRetry={queue.reload} />
        ) : !queue.data?.length ? (
          <EmptyState title="Nothing to review">New revisions appear here after a designer uploads them.</EmptyState>
        ) : (
          <div className="panel overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Revision</th>
                  <th>Analysis</th>
                  <th>Changes</th>
                  <th>Uploaded</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {queue.data.map((q) => (
                  <tr key={q.id}>
                    <td>
                      <span className="font-medium">{q.project.name}</span>
                      <span className="block text-[12px] text-muted">{q.project.code}</span>
                    </td>
                    <td className="whitespace-nowrap">
                      Version {q.baseVersion.versionNumber} to {q.targetVersion.versionNumber}
                      <span className="block text-[12px] text-muted">{q.targetVersion.fileName}</span>
                    </td>
                    <td>
                      <ComparisonStatusBadge status={q.status} />
                      {q.lastError && <span className="mt-1 block text-[12px] text-rejected">{q.lastError}</span>}
                    </td>
                    <td>
                      {q.status === 'COMPLETED' ? (
                        <span className="flex flex-wrap gap-1.5">
                          <Badge tone="pending">{q.counts.pending} awaiting</Badge>
                          {q.counts.approved > 0 && <Badge tone="approved">{q.counts.approved} approved</Badge>}
                          {q.counts.rejected > 0 && <Badge tone="rejected">{q.counts.rejected} rejected</Badge>}
                          {q.counts.inferred > 0 && <Badge tone="inferred">{q.counts.inferred} inferred</Badge>}
                          {q.counts.unverified > 0 && <Badge tone="rejected">{q.counts.unverified} unverified</Badge>}
                        </span>
                      ) : (
                        <span className="text-muted">Waiting for analysis</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap text-muted">
                      {formatDateTime(q.targetVersion.uploadedAt)}
                      <span className="block text-[12px]">{q.targetVersion.uploadedBy?.name}</span>
                    </td>
                    <td className="text-right">
                      <Link to={`/comparisons/${q.id}`} className="font-medium text-brand hover:underline">
                        Review
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-2 text-[15px]">Decision history</h2>
        {history.loading && !history.data ? (
          <LoadingBlock label="Loading history" />
        ) : history.error ? (
          <ErrorBlock error={history.error} onRetry={history.reload} />
        ) : !history.data?.length ? (
          <EmptyState title="No decisions yet" />
        ) : (
          <div className="panel overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Decided</th>
                  <th>Project</th>
                  <th>Change</th>
                  <th>Decision</th>
                  <th>Comment</th>
                </tr>
              </thead>
              <tbody>
                {history.data.map((h) => (
                  <tr key={h.id}>
                    <td className="whitespace-nowrap text-muted">
                      {formatDateTime(h.createdAt)}
                      <span className="block text-[12px]">{h.reviewer.name}</span>
                    </td>
                    <td>{h.changeItem.project.name}</td>
                    <td>
                      <Link to={`/comparisons/${h.changeItem.comparisonId}`} className="font-medium hover:underline">
                        {h.changeItem.field}
                      </Link>
                      <span className="block text-[13px]">
                        <ChangeValue oldValue={h.changeItem.oldValue} newValue={h.changeItem.newValue} />
                      </span>
                    </td>
                    <td>
                      <Badge tone={h.decision === 'APPROVED' ? 'approved' : 'rejected'}>{h.decision === 'APPROVED' ? 'Approved' : 'Rejected'}</Badge>
                    </td>
                    <td className="max-w-[320px] text-[13px]">{h.comment ?? <span className="text-faint">No comment</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
