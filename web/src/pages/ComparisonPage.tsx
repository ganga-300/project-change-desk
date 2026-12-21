import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { CertaintyBadge, ChangeValue, DepartmentList, EvidenceBadge } from '../components/ChangeBits';
import { HighlightedDocument } from '../components/HighlightedDocument';
import { ChangeStatusBadge, ComparisonStatusBadge, VersionStatusBadge } from '../components/StatusBadges';
import { Button, cx, EmptyState, ErrorBlock, LoadingBlock, Notice, PageHeader, TextArea } from '../components/ui';
import { useShell } from '../layout/ShellContext';
import { api, ApiError } from '../lib/api';
import { formatDateTime } from '../lib/format';
import type { ChangeItem, ComparisonDetail } from '../lib/types';
import { useApi } from '../lib/useApi';

export function ComparisonPage() {
  const { comparisonId } = useParams();
  const { can } = useAuth();
  const { refreshCounts } = useShell();
  const { data: c, error, loading, reload, setData } = useApi<ComparisonDetail>(`/comparisons/${comparisonId}`);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [retryError, setRetryError] = useState<string | null>(null);

  if (loading && !c) return <LoadingBlock label="Loading comparison" />;
  if (error || !c) return <ErrorBlock error={error ?? new Error('Comparison not found')} onRetry={reload} />;

  const inReview = c.targetVersion.status === 'PENDING_REVIEW';
  const canDecide = can('change:review') && inReview && c.status === 'COMPLETED';
  const decided = c.changes.filter((x) => x.status !== 'PENDING').length;

  async function retry() {
    setRetrying(true);
    setRetryError(null);
    try {
      setData(await api<ComparisonDetail>(`/comparisons/${comparisonId}/retry`, { method: 'POST' }));
      refreshCounts();
    } catch (err) {
      setRetryError(err instanceof ApiError ? err.message : 'Retry failed.');
    } finally {
      setRetrying(false);
    }
  }

  const afterDecision = () => {
    reload();
    refreshCounts();
  };

  return (
    <>
      <p className="mb-2 text-[13px]">
        <Link to={`/projects/${c.project.id}`} className="text-muted hover:text-ink hover:underline">
          {c.project.name}
        </Link>
      </p>
      <PageHeader
        title={`Version ${c.baseVersion.versionNumber} compared with version ${c.targetVersion.versionNumber}`}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <ComparisonStatusBadge status={c.status} />
            <VersionStatusBadge status={c.targetVersion.status} />
            <span>
              Uploaded by {c.targetVersion.uploadedBy?.name ?? 'seed import'} on {formatDateTime(c.targetVersion.uploadedAt)}
            </span>
          </span>
        }
      />

      {c.status === 'FAILED' && (
        <div className="mb-5">
          <Notice tone="rejected">
            <p className="font-medium">The AI comparison failed: {c.lastError}</p>
            <p className="mt-0.5 text-muted">
              Version {c.targetVersion.versionNumber} is saved and stays in review. Attempts so far: {c.attempts}.
            </p>
            {can('comparison:run') && (
              <Button className="mt-2" onClick={retry} busy={retrying}>
                Retry comparison
              </Button>
            )}
            {retryError && <p className="mt-2 text-rejected">{retryError}</p>}
          </Notice>
        </div>
      )}
      {(c.status === 'PENDING' || c.status === 'PROCESSING') && (
        <div className="mb-5">
          <Notice tone="pending">
            The comparison is {c.status === 'PROCESSING' ? 'running' : 'queued'}.{' '}
            <button onClick={reload} className="font-medium text-brand hover:underline">
              Refresh
            </button>
          </Notice>
        </div>
      )}

      {c.status === 'COMPLETED' && (
        <section className="mb-7">
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[15px]">Detected changes</h2>
            <p className="text-[12px] text-muted">
              {decided} of {c.changes.length} decided. Analysed by {c.model}
              {c.promptTokens != null && `, ${c.promptTokens + (c.completionTokens ?? 0)} tokens`}.
            </p>
          </div>
          {canDecide && <PolicyHint />}
          {c.changes.length === 0 ? (
            <NoChanges comparison={c} canDecide={canDecide} onDone={afterDecision} />
          ) : (
            <ol className="panel divide-y divide-line">
              {c.changes.map((change) => (
                <ChangeRow
                  key={change.id}
                  change={change}
                  active={activeId === change.id}
                  onSelect={() => setActiveId(activeId === change.id ? null : change.id)}
                  canDecide={canDecide && change.status === 'PENDING'}
                  onDecided={afterDecision}
                />
              ))}
            </ol>
          )}
        </section>
      )}

      <section>
        <h2 className="mb-2 text-[15px]">Documents</h2>
        <p className="mb-2 text-[12px] text-muted">Evidence quoted by the AI is highlighted. Select a change to emphasise its evidence.</p>
        <div className="grid gap-3 md:grid-cols-2">
          {[
            { v: c.baseVersion, key: 'oldEvidence' as const },
            { v: c.targetVersion, key: 'newEvidence' as const },
          ].map(({ v, key }) => (
            <div key={v.id} className="panel">
              <div className="flex items-center justify-between border-b border-line px-4 py-2">
                <span className="text-[13px] font-medium">
                  Version {v.versionNumber}
                  <span className="ml-2 font-normal text-muted">{v.fileName}</span>
                </span>
                <VersionStatusBadge status={v.status} />
              </div>
              <div className="px-4 py-3">
                <HighlightedDocument
                  content={v.content}
                  highlights={c.changes.map((ch) => ({ id: ch.id, text: ch[key], active: ch.id === activeId }))}
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function PolicyHint() {
  const { session } = useAuth();
  return <p className="mb-2 text-[12px] text-muted">{session?.organization.approval.description}</p>;
}

function ChangeRow(props: { change: ChangeItem; active: boolean; onSelect: () => void; canDecide: boolean; onDecided: () => void }) {
  const { change, active, onSelect, canDecide, onDecided } = props;
  return (
    <li className={cx('px-4 py-3', active && 'bg-paper shadow-[inset_3px_0_0_var(--color-brand)]')}>
      <div className="grid gap-x-6 gap-y-2 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={onSelect} className="text-left font-medium hover:underline" aria-pressed={active}>
              {change.field}
            </button>
            <ChangeStatusBadge status={change.status} />
          </div>
          <p className="mt-1 text-[15px]">
            <ChangeValue oldValue={change.oldValue} newValue={change.newValue} />
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <EvidenceBadge verified={change.evidenceVerified} />
            <CertaintyBadge certainty={change.certainty} rationale={change.rationale} />
          </div>
          {change.certainty === 'INFERRED' && change.rationale && (
            <p className="mt-1.5 text-[12px] text-inferred">AI inference: {change.rationale}</p>
          )}
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[13px]">
          <dt className="text-muted">Affects</dt>
          <dd>
            <DepartmentList departments={change.departments} />
          </dd>
          <dt className="text-muted">Suggested</dt>
          <dd>{change.suggestedAction}</dd>
        </dl>
      </div>

      {change.decisions.length > 0 && (
        <ul className="mt-3 border-t border-line-soft pt-2 text-[12px] text-muted">
          {change.decisions.map((d) => (
            <li key={d.id}>
              <span className={d.decision === 'APPROVED' ? 'text-approved' : 'text-rejected'}>
                {d.decision === 'APPROVED' ? 'Approved' : 'Rejected'}
              </span>{' '}
              by {d.reviewer.name} on {formatDateTime(d.createdAt)}
              {d.comment && <span className="text-ink">: “{d.comment}”</span>}
            </li>
          ))}
        </ul>
      )}

      {canDecide && <DecisionForm changeId={change.id} onDecided={onDecided} />}
    </li>
  );
}

function DecisionForm({ changeId, onDecided }: { changeId: string; onDecided: () => void }) {
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState<'APPROVED' | 'REJECTED' | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function decide(decision: 'APPROVED' | 'REJECTED') {
    setBusy(decision);
    setError(null);
    try {
      await api(`/changes/${changeId}/decision`, { method: 'POST', json: { decision, comment: comment.trim() || null } });
      onDecided();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the decision.');
      setBusy(null);
    }
  }

  return (
    <div className="mt-3 flex flex-wrap items-start gap-2 border-t border-line-soft pt-3">
      <TextArea
        rows={1}
        maxLength={1000}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Comment for the decision history"
        aria-label="Review comment"
        className="min-h-8 min-w-[240px] flex-1 resize-y"
      />
      <Button variant="approve" busy={busy === 'APPROVED'} disabled={busy !== null} onClick={() => decide('APPROVED')}>
        Approve
      </Button>
      <Button variant="reject" busy={busy === 'REJECTED'} disabled={busy !== null} onClick={() => decide('REJECTED')}>
        Reject
      </Button>
      {error && (
        <p role="alert" className="w-full text-[12px] text-rejected">
          {error}
        </p>
      )}
    </div>
  );
}

function NoChanges({ comparison, canDecide, onDone }: { comparison: ComparisonDetail; canDecide: boolean; onDone: () => void }) {
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function close(decision: 'APPROVED' | 'REJECTED') {
    setBusy(true);
    setError(null);
    try {
      await api(`/comparisons/${comparison.id}/close`, { method: 'POST', json: { decision, comment: comment.trim() || null } });
      onDone();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the decision.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <EmptyState title="The AI found no differences between these versions">
      {canDecide && (
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <TextArea rows={1} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Comment" className="max-w-xs" />
          <Button variant="approve" busy={busy} onClick={() => close('APPROVED')}>
            Accept version
          </Button>
          <Button variant="reject" disabled={busy} onClick={() => close('REJECTED')}>
            Reject version
          </Button>
          {error && <p className="w-full text-rejected">{error}</p>}
        </div>
      )}
    </EmptyState>
  );
}
