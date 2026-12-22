import { ArrowLeft, CloudUpload, Download, Eye, EyeOff, FileDiff, FileText, History, X } from 'lucide-react';
import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { Card, IconTile, linkButton, When } from '../components/app';
import { ComparisonStatusBadge, VersionStatusBadge } from '../components/StatusBadges';
import { Badge, Button, cx, EmptyState, ErrorBlock, LoadingBlock, Notice, PageHeader, Spinner } from '../components/ui';
import { useShell } from '../layout/ShellContext';
import { api, ApiError } from '../lib/api';
import { downloadVersionFile } from '../lib/download';
import { formatBytes } from '../lib/format';
import type { ComparisonDetail, ProjectDetail, VersionSummary } from '../lib/types';
import { useApi } from '../lib/useApi';

const MAX_BYTES = 2 * 1024 * 1024;
const ACCEPTED = ['.txt', '.pdf'];

export function ProjectDetailPage() {
  const { projectId } = useParams();
  const { can } = useAuth();
  const { data: project, error, loading, reload } = useApi<ProjectDetail>(`/projects/${projectId}`);

  if (loading && !project) return <LoadingBlock label="Loading project" />;
  if (error || !project) return <ErrorBlock error={error ?? new Error('Project not found')} onRetry={reload} />;

  const pending = project.versions.find((v) => v.status === 'PENDING_REVIEW');
  const pendingComparison = pending ? project.comparisons.find((c) => c.targetVersion.versionNumber === pending.versionNumber) : undefined;

  return (
    <>
      <Link to="/projects" className="mb-3 inline-flex items-center gap-1.5 rounded text-[13px] text-muted hover:text-ink">
        <ArrowLeft aria-hidden size={14} /> All projects
      </Link>
      <PageHeader
        title={project.name}
        description={
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {project.code}
            {project.currentVersion && <Badge tone="approved">Version {project.currentVersion.versionNumber} is current</Badge>}
          </span>
        }
        actions={
          pendingComparison && can('review:read') ? (
            <Link to={`/comparisons/${pendingComparison.id}`} className={can('change:review') ? linkButton.primary : linkButton.secondary}>
              <FileDiff aria-hidden size={15} /> {can('change:review') ? 'Review' : 'View'} version {pending?.versionNumber}
            </Link>
          ) : undefined
        }
      />

      {pending && (
        <div className="mb-6">
          <Notice tone="pending">
            <span className="font-medium">Version {pending.versionNumber} is in review.</span> It becomes current once a reviewer has decided on its changes
            {can('document:upload') ? ', and then you can upload the next version.' : '.'}
          </Notice>
        </div>
      )}

      {can('document:upload') && !pending && <UploadPanel project={project} onUploaded={reload} />}

      <div className="grid gap-6">
        <Card title="Version history" icon={History}>
          {project.versions.length ? (
            <ul className="divide-y divide-line-soft">
              {project.versions.map((v) => (
                <VersionRow key={v.id} v={v} projectId={project.id} isCurrent={v.id === project.currentVersion?.id} />
              ))}
            </ul>
          ) : (
            <EmptyState icon={FileText} title="No versions yet">
              The first upload becomes the baseline brief.
            </EmptyState>
          )}
        </Card>

        {project.comparisons.length > 0 && (
          <Card title="Comparisons" icon={FileDiff}>
            <ul className="divide-y divide-line-soft">
              {project.comparisons.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
                  <div className="min-w-0 flex-1 basis-[200px]">
                    <p className="font-medium">
                      Version {c.baseVersion.versionNumber} to {c.targetVersion.versionNumber}
                    </p>
                    <p className="text-[12px] text-muted">
                      {c.status === 'COMPLETED' && `${c._count.changes} ${c._count.changes === 1 ? 'change' : 'changes'} found, `}
                      <When iso={c.completedAt ?? c.createdAt} />
                      {c.attempts > 1 && `, ${c.attempts} attempts`}
                    </p>
                    {c.lastError && <p className="mt-1 text-[12px] text-rejected">{c.lastError}</p>}
                  </div>
                  <ComparisonStatusBadge status={c.status} />
                  {can('review:read') && (
                    <Link to={`/comparisons/${c.id}`} className={linkButton.secondary} aria-label={`Open comparison of version ${c.baseVersion.versionNumber} and ${c.targetVersion.versionNumber}`}>
                      Open
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </>
  );
}

function VersionRow({ v, projectId, isCurrent }: { v: VersionSummary; projectId: string; isCurrent: boolean }) {
  const { can } = useAuth();
  const [open, setOpen] = useState(false);
  // The server refuses unapproved text to roles outside the review, so do not offer it.
  const readable = can('review:read') || v.status === 'APPROVED' || v.status === 'BASELINE';
  const [downloadError, setDownloadError] = useState(false);
  const text = useApi<{ content: string; approvedContent: string | null }>(open ? `/projects/${projectId}/versions/${v.id}` : null);
  const download = () => {
    setDownloadError(false);
    downloadVersionFile(projectId, v.id, v.fileName).catch(() => setDownloadError(true));
  };
  return (
    <li className="px-5 py-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <IconTile icon={FileText} tone={isCurrent ? 'brand' : 'neutral'} />
        <div className="min-w-0 flex-1 basis-[200px]">
          <p className="flex flex-wrap items-center gap-2">
            <span className="font-medium">Version {v.versionNumber}</span>
            <VersionStatusBadge status={v.status} />
            {isCurrent && <Badge tone="brand">Current</Badge>}
          </p>
          <p className="mt-0.5 text-[12px] break-words text-muted">
            {v.fileName} ({v.mimeType === 'application/pdf' ? 'PDF' : 'Text'}, {formatBytes(v.sizeBytes)}), {v.uploadedBy?.name ?? 'imported'} <When iso={v.uploadedAt} />
          </p>
        </div>
        {readable && (
          <div className="flex gap-1">
            <Button variant="ghost" onClick={() => setOpen(!open)} aria-expanded={open}>
              {open ? <EyeOff aria-hidden size={15} /> : <Eye aria-hidden size={15} />} {open ? 'Hide' : 'Read'}
            </Button>
            <Button variant="ghost" onClick={download} aria-label={`Download version ${v.versionNumber}`}>
              <Download aria-hidden size={15} /> <span className="hidden sm:inline">Download</span>
            </Button>
          </div>
        )}
      </div>
      {downloadError && (
        <p role="alert" className="mt-2 text-[12px] text-rejected">
          The download failed. Try again.
        </p>
      )}
      {open &&
        (text.error ? (
          <div className="mt-3">
            <ErrorBlock error={text.error} onRetry={text.reload} />
          </div>
        ) : text.data ? (
          <div className="mt-3 rounded-lg bg-paper px-4 py-3 text-[13px]">
            {text.data.approvedContent && (
              <p className="mb-2 text-[12px] text-muted">
                Approved text. Changes the reviewer rejected are left out{can('review:read') && '; the download is the file as uploaded'}.
              </p>
            )}
            <p className="leading-6 whitespace-pre-wrap">{text.data.approvedContent ?? text.data.content}</p>
          </div>
        ) : (
          <LoadingBlock label="Loading text" rows={1} />
        ))}
    </li>
  );
}

function UploadPanel({ project, onUploaded }: { project: ProjectDetail; onUploaded: () => void }) {
  const navigate = useNavigate();
  const { refreshCounts, notify } = useShell();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const nextVersion = (project.versions[0]?.versionNumber ?? 0) + 1;
  const base = project.currentVersion;

  function pick(f: File | null) {
    setError(null);
    if (inputRef.current) inputRef.current.value = '';
    if (f && !ACCEPTED.some((ext) => f.name.toLowerCase().endsWith(ext))) {
      setFile(null);
      return setError('Choose a .txt file or a text-based .pdf.');
    }
    if (f && f.size > MAX_BYTES) {
      setFile(null);
      return setError('This file is larger than 2 MB.');
    }
    setFile(f);
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    if (!busy) pick(e.dataTransfer.files[0] ?? null);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!file) return;
    setBusy(true);
    setError(null);
    const body = new FormData();
    body.append('file', file);
    try {
      const res = await api<{ comparison: ComparisonDetail | null }>(`/projects/${project.id}/versions`, { method: 'POST', body });
      refreshCounts();
      if (res.comparison) {
        // Completed or failed, the comparison page shows the outcome and offers a retry.
        if (res.comparison.status === 'COMPLETED') notify(`Version ${nextVersion} compared and sent for review`);
        navigate(`/comparisons/${res.comparison.id}`);
        return;
      }
      notify(`Version ${nextVersion} uploaded`);
      setFile(null);
      onUploaded();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Upload failed. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="panel mb-6 p-5" aria-label={`Upload version ${nextVersion}`}>
      <h2 className="text-[16px]">Upload version {nextVersion}</h2>
      <p className="mt-0.5 mb-4 text-[13px] text-muted">
        {base ? `It is compared with version ${base.versionNumber}, then sent to a reviewer.` : 'The first upload becomes the baseline brief for this project.'}
      </p>
      {busy ? (
        <UploadProgress compares={Boolean(base)} fileName={file?.name ?? ''} />
      ) : file ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line px-4 py-3">
          <IconTile icon={FileText} />
          <div className="min-w-0 flex-1 basis-[140px]">
            <p className="font-medium break-words">{file.name}</p>
            <p className="text-[12px] text-muted">{formatBytes(file.size)}</p>
          </div>
          <Button variant="ghost" onClick={() => pick(null)} type="button" aria-label="Remove file" className="w-9 !px-0">
            <X aria-hidden size={16} />
          </Button>
          <Button type="submit" variant="primary">
            <CloudUpload aria-hidden size={15} /> {base ? 'Upload and compare' : 'Upload'}
          </Button>
        </div>
      ) : (
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cx(
            'flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors focus-within:border-brand hover:border-brand',
            dragging ? 'border-brand bg-[var(--color-tint)]' : 'border-line bg-paper',
          )}
        >
          <CloudUpload aria-hidden size={26} className="mb-2 text-brand" />
          <span className="font-medium">
            <span className="text-brand underline underline-offset-2">Choose a file</span> or drop it here
          </span>
          <span className="mt-0.5 text-[12px] text-muted">TXT or text-based PDF, up to 2 MB</span>
          <input ref={inputRef} type="file" accept=".txt,.pdf,text/plain,application/pdf" onChange={(e) => pick(e.target.files?.[0] ?? null)} className="sr-only" />
        </label>
      )}
      {error && (
        <p role="alert" className="mt-3 text-[13px] text-rejected">
          {error}
        </p>
      )}
    </form>
  );
}

/** One request covers upload and comparison, so this names what is happening without claiming a percentage. */
function UploadProgress({ compares, fileName }: { compares: boolean; fileName: string }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <div role="status" className="flex items-center gap-3 rounded-xl border border-[var(--color-tint-line)] bg-[var(--color-tint)] px-4 py-4">
      <span className="text-brand">
        <Spinner size={20} />
      </span>
      <div className="min-w-0">
        <p className="font-medium break-words">{compares ? 'Comparing the two versions' : `Uploading ${fileName}`}</p>
        <p className="text-[12px] text-muted">{compares ? 'Finding what changed and checking each quote against the documents. Keep this page open.' : 'This takes a moment.'}</p>
      </div>
      <span aria-hidden className="ml-auto text-[13px] text-muted">
        {seconds}s
      </span>
    </div>
  );
}
