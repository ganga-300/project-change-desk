import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { ComparisonStatusBadge, VersionStatusBadge } from '../components/StatusBadges';
import { Button, ErrorBlock, LoadingBlock, Notice, PageHeader } from '../components/ui';
import { useShell } from '../layout/ShellContext';
import { api, ApiError } from '../lib/api';
import { downloadVersionFile } from '../lib/download';
import { formatBytes, formatDateTime } from '../lib/format';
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
      <p className="mb-2 text-[13px]">
        <Link to="/projects" className="text-muted hover:text-ink hover:underline">
          Projects
        </Link>
      </p>
      <PageHeader
        title={project.name}
        description={
          <>
            {project.code}.{' '}
            {project.currentVersion
              ? `Current brief is version ${project.currentVersion.versionNumber}, uploaded ${formatDateTime(project.currentVersion.uploadedAt)}.`
              : 'No brief uploaded yet.'}
          </>
        }
      />

      {pending && (
        <div className="mb-5">
          <Notice tone="pending">
            Version {pending.versionNumber} is awaiting review and will not become current until a reviewer decides on its changes.{' '}
            {pendingComparison && (can('review:read') ? (
              <Link to={`/comparisons/${pendingComparison.id}`} className="font-medium text-brand hover:underline">
                Open the comparison
              </Link>
            ) : null)}
          </Notice>
        </div>
      )}

      {can('document:upload') && <UploadPanel project={project} blocked={Boolean(pending)} onUploaded={reload} />}

      <section className="mb-7">
        <h2 className="mb-2 text-[15px]">Version history</h2>
        <VersionTable projectId={project.id} versions={project.versions} currentId={project.currentVersion?.id} />
      </section>

      {project.comparisons.length > 0 && (
        <section>
          <h2 className="mb-2 text-[15px]">AI comparisons</h2>
          <div className="panel overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Compared</th>
                  <th>Status</th>
                  <th className="text-right">Changes found</th>
                  <th className="text-right">Attempts</th>
                  <th>Run at</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {project.comparisons.map((c) => (
                  <tr key={c.id}>
                    <td>
                      Version {c.baseVersion.versionNumber} to version {c.targetVersion.versionNumber}
                    </td>
                    <td>
                      <ComparisonStatusBadge status={c.status} />
                      {c.lastError && <span className="mt-1 block text-[12px] text-rejected">{c.lastError}</span>}
                    </td>
                    <td className="text-right">{c.status === 'COMPLETED' ? c._count.changes : '–'}</td>
                    <td className="text-right">{c.attempts}</td>
                    <td className="text-muted">{formatDateTime(c.completedAt ?? c.createdAt)}</td>
                    <td className="text-right">
                      {can('review:read') && (
                        <Link to={`/comparisons/${c.id}`} className="font-medium text-brand hover:underline">
                          View
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}

function VersionTable({ projectId, versions, currentId }: { projectId: string; versions: VersionSummary[]; currentId?: string }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const { data: opened, loading } = useApi<VersionSummary & { content: string }>(openId ? `/projects/${projectId}/versions/${openId}` : null);

  if (!versions.length) {
    return <div className="panel px-4 py-6 text-[13px] text-muted">No versions yet. The first upload becomes the baseline brief.</div>;
  }
  return (
    <div className="panel overflow-x-auto">
      <table className="data-table">
        <thead>
          <tr>
            <th>Version</th>
            <th>File</th>
            <th>Status</th>
            <th>Uploaded by</th>
            <th>Uploaded</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {versions.map((v) => (
            <VersionRow
              key={v.id}
              v={v}
              isCurrent={v.id === currentId}
              open={openId === v.id}
              onToggle={() => setOpenId(openId === v.id ? null : v.id)}
              content={openId === v.id ? (loading ? null : opened?.content ?? null) : null}
              projectId={projectId}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function VersionRow(props: {
  v: VersionSummary;
  isCurrent: boolean;
  open: boolean;
  onToggle: () => void;
  content: string | null;
  projectId: string;
}) {
  const { v, isCurrent, open, onToggle, content, projectId } = props;
  const [downloadError, setDownloadError] = useState(false);
  return (
    <>
      <tr>
        <td className="whitespace-nowrap font-medium">
          Version {v.versionNumber}
          {isCurrent && <span className="ml-2 text-[12px] font-normal text-brand">Current</span>}
        </td>
        <td className="min-w-[180px] break-all">
          {v.fileName}
          <span className="block text-[12px] text-muted">
            {v.mimeType === 'application/pdf' ? 'PDF' : 'Text'}, {formatBytes(v.sizeBytes)}
          </span>
        </td>
        <td>
          <VersionStatusBadge status={v.status} />
        </td>
        <td>{v.uploadedBy?.name ?? <span className="text-muted">Seed import</span>}</td>
        <td className="whitespace-nowrap text-muted">{formatDateTime(v.uploadedAt)}</td>
        <td className="whitespace-nowrap text-right">
          <Button variant="ghost" onClick={onToggle} aria-expanded={open}>
            {open ? 'Hide text' : 'Show text'}
          </Button>
          <Button
            variant="ghost"
            onClick={() => downloadVersionFile(projectId, v.id, v.fileName).catch(() => setDownloadError(true))}
          >
            {downloadError ? 'Download failed' : 'Download'}
          </Button>
        </td>
      </tr>
      {open && (
        <tr>
          <td colSpan={6} className="bg-paper">
            {content === null ? (
              <span className="text-muted">Loading text</span>
            ) : (
              <p className="max-w-[80ch] whitespace-pre-wrap text-[13px] leading-6">{content}</p>
            )}
          </td>
        </tr>
      )}
    </>
  );
}

function UploadPanel({ project, blocked, onUploaded }: { project: ProjectDetail; blocked: boolean; onUploaded: () => void }) {
  const navigate = useNavigate();
  const { refreshCounts } = useShell();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<ComparisonDetail | null>(null);
  const nextVersion = (project.versions[0]?.versionNumber ?? 0) + 1;

  function onPick(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] ?? null;
    setError(null);
    setFailed(null);
    if (f && !ACCEPTED.some((ext) => f.name.toLowerCase().endsWith(ext))) {
      setError('Choose a .txt file or a text-based .pdf.');
      setFile(null);
      return;
    }
    if (f && f.size > MAX_BYTES) {
      setError('This file is larger than 2 MB.');
      setFile(null);
      return;
    }
    setFile(f);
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
      setFile(null);
      if (inputRef.current) inputRef.current.value = '';
      refreshCounts();
      if (res.comparison?.status === 'COMPLETED') {
        navigate(`/comparisons/${res.comparison.id}`);
        return;
      }
      if (res.comparison?.status === 'FAILED') setFailed(res.comparison);
      onUploaded();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Upload failed. Try again.');
    } finally {
      setBusy(false);
    }
  }

  async function retry() {
    if (!failed) return;
    setBusy(true);
    try {
      const c = await api<ComparisonDetail>(`/comparisons/${failed.id}/retry`, { method: 'POST' });
      if (c.status === 'COMPLETED') navigate(`/comparisons/${c.id}`);
      else setFailed(c);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Retry failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel mb-7 p-4">
      <form onSubmit={onSubmit} className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px]">Upload version {nextVersion}</h2>
          <p className="text-[13px] text-muted">
            {project.currentVersion
              ? `It will be compared with version ${project.currentVersion.versionNumber} and sent for review.`
              : 'The first upload becomes the baseline brief for this project.'}{' '}
            TXT or text-based PDF, up to 2 MB.
          </p>
          <input
            ref={inputRef}
            type="file"
            accept=".txt,.pdf,text/plain,application/pdf"
            onChange={onPick}
            disabled={blocked || busy}
            aria-label="Choose a brief file"
            className="mt-3 block w-full text-[13px] file:mr-3 file:h-8 file:cursor-pointer file:rounded-[var(--radius-md)] file:border file:border-line file:bg-paper file:px-3 file:text-[13px] file:font-medium disabled:opacity-50"
          />
        </div>
        <Button type="submit" variant="primary" busy={busy} disabled={!file || blocked}>
          {busy ? (project.currentVersion ? 'Uploading and analysing' : 'Uploading') : 'Upload'}
        </Button>
      </form>
      {blocked && <p className="mt-3 text-[13px] text-muted">Uploads are paused until the version in review is decided.</p>}
      {error && (
        <p role="alert" className="mt-3 text-[13px] text-rejected">
          {error}
        </p>
      )}
      {failed && (
        <div className="mt-3">
          <Notice tone="rejected">
            <p>
              The version was saved, but the AI comparison failed: {failed.lastError}. It stays in review until the comparison succeeds.
            </p>
            <Button className="mt-2" onClick={retry} busy={busy}>
              Retry comparison
            </Button>
          </Notice>
        </div>
      )}
    </section>
  );
}
