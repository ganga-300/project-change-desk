import { ArrowLeft, Building2, Check, CircleCheck, FileDiff, Lightbulb, MessageSquare, Quote, RotateCcw, ScanSearch, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { Avatar, DecisionProgress, DepartmentChips, Tabs, When } from '../components/app';
import { HighlightedDocument } from '../components/HighlightedDocument';
import { ChangeStatusBadge, ComparisonStatusBadge, VersionStatusBadge } from '../components/StatusBadges';
import { Button, cx, EmptyState, ErrorBlock, LoadingBlock, Notice, PageHeader, TextArea } from '../components/ui';
import { useShell } from '../layout/ShellContext';
import { api, ApiError } from '../lib/api';
import type { ChangeItem, ComparisonDetail } from '../lib/types';
import { useApi } from '../lib/useApi';

export function ComparisonPage() {
  const { comparisonId } = useParams();
  const { session, can } = useAuth();
  const { refreshCounts, notify } = useShell();
  const { data: c, error, loading, reload, setData } = useApi<ComparisonDetail>(`/comparisons/${comparisonId}`);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [retryError, setRetryError] = useState<string | null>(null);

  if (loading && !c) return <LoadingBlock label="Loading comparison" rows={4} />;
  if (error || !c) return <ErrorBlock error={error ?? new Error('Comparison not found')} onRetry={reload} />;

  const inReview = c.targetVersion.status === 'PENDING_REVIEW';
  const canDecide = can('change:review') && inReview && c.status === 'COMPLETED';
  const approved = c.changes.filter((x) => x.status === 'APPROVED').length;
  const rejected = c.changes.filter((x) => x.status === 'REJECTED').length;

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

  const afterDecision = (message: string) => {
    notify(message);
    reload();
    refreshCounts();
  };

  return (
    <>
      <Link to={`/projects/${c.project.id}`} className="mb-3 inline-flex items-center gap-1.5 rounded text-[13px] text-muted hover:text-ink">
        <ArrowLeft aria-hidden size={14} /> {c.project.name}
      </Link>
      <PageHeader
        title={`Version ${c.baseVersion.versionNumber} compared with version ${c.targetVersion.versionNumber}`}
        description={
          <span className="flex flex-wrap items-center gap-2 text-[13px]">
            {c.status === 'COMPLETED' ? <VersionStatusBadge status={c.targetVersion.status} /> : <ComparisonStatusBadge status={c.status} />}
            <span>
              Uploaded by {c.targetVersion.uploadedBy?.name ?? 'import'} <When iso={c.targetVersion.uploadedAt} />
            </span>
          </span>
        }
        actions={
          c.status === 'COMPLETED' && c.changes.length > 0 ? (
            <div className="w-44">
              <DecisionProgress total={c.changes.length} approved={approved} rejected={rejected} />
            </div>
          ) : undefined
        }
      />

      {c.status === 'FAILED' && (
        <div className="mb-6">
          <Notice tone="rejected">
            <p className="font-medium">The comparison did not finish: {c.lastError}</p>
            <p className="mt-0.5 text-muted">
              Version {c.targetVersion.versionNumber} is saved and stays in review. Attempts so far: {c.attempts}.
            </p>
            {can('comparison:run') && (
              <Button className="mt-3" onClick={retry} busy={retrying}>
                {!retrying && <RotateCcw aria-hidden size={14} />} {retrying ? 'Comparing again' : 'Compare again'}
              </Button>
            )}
            {retryError && <p className="mt-2 text-rejected">{retryError}</p>}
          </Notice>
        </div>
      )}
      {(c.status === 'PENDING' || c.status === 'PROCESSING') && (
        <div className="mb-6">
          <Notice tone="pending">
            <p>The comparison is {c.status === 'PROCESSING' ? 'running' : 'queued'}.</p>
            <Button className="mt-2" onClick={reload}>
              <RotateCcw aria-hidden size={14} /> Check again
            </Button>
          </Notice>
        </div>
      )}

      <div className={cx('grid items-start gap-6', c.status === 'COMPLETED' && 'xl:grid-cols-[minmax(0,1fr)_380px]')}>
        {c.status === 'COMPLETED' && (
          <section aria-label="Changes" className="min-w-0">
            {canDecide && c.changes.length > 0 && <p className="mb-3 text-[13px] text-muted">{session?.organization.approval.description}</p>}
            {c.changes.length === 0 ? (
              <div className="panel">
                <NoChanges comparison={c} canDecide={canDecide} onDone={() => afterDecision('Decision saved')} />
              </div>
            ) : (
              <ol className="grid gap-4">
                {c.changes.map((change) => (
                  <ChangeCard
                    key={change.id}
                    change={change}
                    versions={[c.baseVersion.versionNumber, c.targetVersion.versionNumber]}
                    active={activeId === change.id}
                    onSelect={() => setActiveId(activeId === change.id ? null : change.id)}
                    canDecide={canDecide && change.status === 'PENDING'}
                    onDecided={afterDecision}
                  />
                ))}
              </ol>
            )}
            <p className="mt-3 text-[12px] text-muted">
              Analysed by {c.model}
              {c.promptTokens != null && `, ${c.promptTokens + (c.completionTokens ?? 0)} tokens`}.
            </p>
          </section>
        )}
        <DocumentViewer comparison={c} activeId={activeId} />
      </div>
    </>
  );
}

/** Both briefs with quoted evidence marked. Selecting a change scrolls its quote into view. */
function DocumentViewer({ comparison: c, activeId }: { comparison: ComparisonDetail; activeId: string | null }) {
  const [side, setSide] = useState<'old' | 'new'>('new');
  const scroller = useRef<HTMLDivElement>(null);
  const version = side === 'old' ? c.baseVersion : c.targetVersion;
  const key = side === 'old' ? 'oldEvidence' : 'newEvidence';

  useEffect(() => {
    const box = scroller.current;
    const mark = box?.querySelector<HTMLElement>('[data-active]');
    // Scroll only the document box, never the page.
    if (box && mark) box.scrollTop += mark.getBoundingClientRect().top - box.getBoundingClientRect().top - box.clientHeight / 3;
  }, [activeId, side]);

  return (
    <section aria-label="Documents" className="panel min-w-0 overflow-hidden xl:sticky xl:top-20">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line-soft px-4 py-2.5">
        <Tabs
          label="Document version"
          value={side}
          onChange={setSide}
          tabs={[
            { id: 'old', label: `Version ${c.baseVersion.versionNumber}` },
            { id: 'new', label: `Version ${c.targetVersion.versionNumber}` },
          ]}
        />
        <VersionStatusBadge status={version.status} />
      </header>
      <div ref={scroller} tabIndex={0} aria-label={`Text of version ${version.versionNumber}`} className="max-h-[60vh] overflow-y-auto px-5 py-4">
        <p className="mb-2 text-[12px] break-words text-muted">{version.fileName}</p>
        <HighlightedDocument content={version.content} highlights={c.changes.map((ch) => ({ id: ch.id, text: ch[key], active: ch.id === activeId }))} />
      </div>
    </section>
  );
}

function ValueBox({ label, value, quote, tone }: { label: string; value: string | null; quote: string | null; tone: 'old' | 'new' }) {
  return (
    <div className={cx('min-w-0 rounded-lg px-4 py-3', tone === 'old' ? 'bg-rejected-bg' : 'bg-approved-bg')}>
      <p className="text-[12px] text-muted">{label}</p>
      <p className={cx('mt-0.5 text-[16px] font-semibold break-words', value ? (tone === 'old' ? 'text-rejected line-through decoration-1' : 'text-approved') : 'text-muted')}>
        {value ?? (tone === 'old' ? 'Not stated' : 'Removed')}
      </p>
      {quote && (
        <p className="mt-2 flex gap-1.5 text-[13px] text-ink/80">
          <Quote aria-hidden size={13} className="mt-1 shrink-0 text-muted" />
          <q className="min-w-0 break-words [quotes:none]">{quote}</q>
        </p>
      )}
    </div>
  );
}

function ChangeCard(props: { change: ChangeItem; versions: [number, number]; active: boolean; onSelect: () => void; canDecide: boolean; onDecided: (message: string) => void }) {
  const { change, versions, active, onSelect, canDecide, onDecided } = props;
  return (
    <li className={cx('panel overflow-hidden', active && '!border-brand ring-1 ring-brand')}>
      <div className="p-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h2 className="text-[16px]">{change.field}</h2>
          <ChangeStatusBadge status={change.status} />
          <Button variant="ghost" onClick={onSelect} aria-pressed={active} className="ml-auto !h-8 !px-2">
            <ScanSearch aria-hidden size={15} /> {active ? 'Clear highlight' : 'Find in brief'}
          </Button>
        </div>

        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <ValueBox tone="old" label={`Version ${versions[0]}`} value={change.oldValue} quote={change.oldEvidence} />
          <ValueBox tone="new" label={`Version ${versions[1]}`} value={change.newValue} quote={change.newEvidence} />
        </div>

        {change.evidenceVerified ? (
          <p className="mt-2.5 flex items-center gap-1.5 text-[12px] text-approved">
            <ShieldCheck aria-hidden size={14} /> Quotes found in the stored documents
          </p>
        ) : (
          <p className="mt-2.5 flex items-start gap-1.5 text-[12px] font-medium text-rejected">
            <ShieldAlert aria-hidden size={14} className="mt-0.5 shrink-0" /> A quote was not found in the documents. Read both versions before deciding.
          </p>
        )}
        {change.certainty === 'INFERRED' && (
          <p className="mt-1.5 flex items-start gap-1.5 text-[12px] text-inferred">
            <Lightbulb aria-hidden size={14} className="mt-0.5 shrink-0" /> Impact is inferred by AI, not stated in the brief{change.rationale && `: ${change.rationale}`}
          </p>
        )}

        <dl className="mt-4 grid gap-x-3 gap-y-2.5 text-[13px] sm:grid-cols-[auto_minmax(0,1fr)]">
          <dt className="flex items-center gap-1.5 text-muted">
            <Building2 aria-hidden size={14} /> Affects
          </dt>
          <dd>
            <DepartmentChips departments={change.departments} />
          </dd>
          <dt className="flex items-start gap-1.5 text-muted">
            <CircleCheck aria-hidden size={14} className="mt-[3px]" /> Suggested
          </dt>
          <dd>{change.suggestedAction}</dd>
        </dl>
      </div>

      {change.decisions.length > 0 && (
        <ul className="border-t border-line-soft bg-paper px-5 py-3 text-[13px]">
          {change.decisions.map((d) => (
            <li key={d.id} className="flex items-start gap-2.5">
              <Avatar name={d.reviewer.name} className="!h-7 !w-7 bg-surface text-[11px] text-brand" />
              <div className="min-w-0 pt-1">
                <p className="text-muted">
                  <span className="font-medium text-ink">{d.reviewer.name}</span> {d.decision === 'APPROVED' ? 'approved' : 'rejected'} this <When iso={d.createdAt} />
                </p>
                {d.comment && (
                  <p className="mt-0.5 flex items-start gap-1.5">
                    <MessageSquare aria-hidden size={13} className="mt-1 shrink-0 text-muted" /> {d.comment}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {canDecide && <DecisionForm change={change} onDecided={onDecided} />}
    </li>
  );
}

function DecisionForm({ change, onDecided }: { change: ChangeItem; onDecided: (message: string) => void }) {
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState<'APPROVED' | 'REJECTED' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);

  async function decide(decision: 'APPROVED' | 'REJECTED') {
    setBusy(decision);
    setError(null);
    try {
      await api(`/changes/${change.id}/decision`, { method: 'POST', json: { decision, comment: comment.trim() || null } });
      onDecided(decision === 'APPROVED' ? `${change.field} approved, teams alerted` : `${change.field} rejected`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the decision.');
      setBusy(null);
      // Most refusals are a missing comment, so put the cursor there.
      box.current?.querySelector('textarea')?.focus();
    }
  }

  return (
    <div ref={box} className="flex flex-wrap items-start gap-2 border-t border-line-soft bg-paper px-5 py-4">
      <TextArea
        rows={1}
        maxLength={1000}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Add a comment"
        aria-label={`Comment on ${change.field}`}
        aria-invalid={Boolean(error)}
        className="min-h-9 min-w-[200px] flex-1 resize-y !py-1.5"
      />
      <Button variant="reject" busy={busy === 'REJECTED'} disabled={busy !== null} onClick={() => decide('REJECTED')}>
        {busy !== 'REJECTED' && <X aria-hidden size={15} />} Reject
      </Button>
      <Button variant="approve" busy={busy === 'APPROVED'} disabled={busy !== null} onClick={() => decide('APPROVED')}>
        {busy !== 'APPROVED' && <Check aria-hidden size={15} />} Approve
      </Button>
      {error && (
        <p role="alert" className="w-full text-[13px] text-rejected">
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
    <EmptyState icon={FileDiff} title="The AI found no differences between these versions">
      {comparison.decisions?.map((d) => (
        <p key={d.id}>
          {d.decision === 'APPROVED' ? 'Accepted' : 'Rejected'} by {d.reviewer.name} <When iso={d.createdAt} />
          {d.comment && `: ${d.comment}`}
        </p>
      ))}
      {canDecide && (
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <TextArea rows={1} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Comment" aria-label="Review comment" className="max-w-xs" />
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
