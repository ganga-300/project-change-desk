import { useMemo, useState, type FormEvent } from 'react';
import { useAuth } from '../auth/AuthContext';
import { ChangeValue } from '../components/ChangeBits';
import { Badge, Button, cx, EmptyState, ErrorBlock, Field, LoadingBlock, PageHeader, TextInput } from '../components/ui';
import { useShell } from '../layout/ShellContext';
import { api, ApiError } from '../lib/api';
import { departmentLabel, formatDate, materialTypeLabel } from '../lib/format';
import type { Department, MaterialItem, MaterialType, ProjectListItem } from '../lib/types';
import { useApi } from '../lib/useApi';

const selectClass = 'h-9 w-full rounded-[var(--radius-md)] border border-line bg-surface px-2 text-[14px]';
const messageOf = (e: unknown) => (e instanceof ApiError ? e.message : 'Something went wrong. Try again.');

/** The earliest due date of a material's open changes, or null when it is up to date. */
const dueAt = (m: MaterialItem) => (m.openFlags.length ? m.openFlags.map((f) => f.dueAt).sort()[0] : null);

export function MaterialsPage() {
  const { can } = useAuth();
  const { refreshCounts } = useShell();
  const canManage = can('material:manage');
  const { data, error, loading, reload } = useApi<MaterialItem[]>('/materials');
  const [adding, setAdding] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Most urgent first; up-to-date materials follow in name order.
  const items = useMemo(
    () => [...(data ?? [])].sort((a, b) => (dueAt(a) ?? '9999').localeCompare(dueAt(b) ?? '9999') || a.name.localeCompare(b.name)),
    [data],
  );
  const outdated = items.filter((m) => m.openFlags.length > 0).length;

  function refresh() {
    reload();
    refreshCounts();
  }

  async function run(id: string, action: () => Promise<unknown>) {
    setBusyId(id);
    setActionError(null);
    try {
      await action();
    } catch (e) {
      setActionError(messageOf(e));
    } finally {
      setBusyId(null);
      refresh();
    }
  }

  const markUpdated = (m: MaterialItem) =>
    run(m.id, () => api(`/materials/${m.id}/updated`, { method: 'POST', json: { flagIds: m.openFlags.map((f) => f.id) } }));
  const remove = (m: MaterialItem) => {
    if (window.confirm(`Remove "${m.name}" from the list? Approved changes will no longer flag it.`)) {
      void run(m.id, () => api(`/materials/${m.id}`, { method: 'DELETE' }));
    }
  };

  const addButton = canManage && !adding && (
    <Button variant="primary" onClick={() => setAdding(true)}>
      Add material
    </Button>
  );

  return (
    <>
      <PageHeader
        title="Materials"
        description={
          outdated
            ? `${outdated} of ${items.length} ${items.length === 1 ? 'material' : 'materials'} ${outdated === 1 ? 'needs' : 'need'} an update after approved changes.`
            : 'Brochures, decks and pages that state project facts. An approved change flags the ones it makes outdated.'
        }
        actions={data?.length ? addButton : undefined}
      />
      {adding && (
        <AddMaterialForm
          onClose={() => setAdding(false)}
          onAdded={() => {
            setAdding(false);
            refresh();
          }}
        />
      )}
      {actionError && (
        <p role="alert" className="mb-3 text-[13px] text-rejected">
          {actionError}
        </p>
      )}
      {loading && !data ? (
        <LoadingBlock label="Loading materials" />
      ) : error ? (
        <ErrorBlock error={error} onRetry={reload} />
      ) : !items.length ? (
        !adding && (
          <EmptyState title="No materials yet" action={addButton}>
            {canManage
              ? 'Add your brochures, sales decks and web pages. When a fact they state changes, they show up here as needing an update.'
              : 'Marketing has not added any brochures, sales decks or web pages yet.'}
          </EmptyState>
        )
      ) : (
        <ul className="panel divide-y divide-line-soft">
          {items.map((m) => (
            <MaterialRow key={m.id} m={m} canManage={canManage} busy={busyId === m.id} onUpdated={() => markUpdated(m)} onRemove={() => remove(m)} />
          ))}
        </ul>
      )}
    </>
  );
}

function MaterialRow({ m, canManage, busy, onUpdated, onRemove }: { m: MaterialItem; canManage: boolean; busy: boolean; onUpdated: () => void; onRemove: () => void }) {
  const due = dueAt(m);
  const overdue = due !== null && new Date(due) < new Date();
  return (
    <li className={cx('flex flex-wrap items-start justify-between gap-x-6 gap-y-3 px-4 py-3.5', due && 'shadow-[inset_3px_0_0_var(--color-pending)]')}>
      <div className="min-w-0 flex-1 basis-[320px]">
        <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="text-[14px] font-medium">{m.name}</span>
          {due ? <Badge tone={overdue ? 'rejected' : 'pending'}>{overdue ? 'Overdue' : 'Needs update'}</Badge> : <Badge tone="approved">Up to date</Badge>}
        </p>
        <p className="mt-0.5 text-[13px] text-muted">
          {materialTypeLabel[m.type]} for {m.project.name}, kept by {departmentLabel[m.department]}
          {m.url && (
            <>
              {', '}
              <a href={m.url} target="_blank" rel="noopener noreferrer" className="text-brand hover:underline">
                open link
              </a>
            </>
          )}
        </p>
        {due ? (
          <ul className="mt-2 space-y-1 text-[13px]">
            {m.openFlags.map((f) => (
              <li key={f.id} className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-medium">{f.change.field}</span>
                <ChangeValue oldValue={f.change.oldValue} newValue={f.change.newValue} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-[13px] text-muted">States: {m.facts.join(', ')}</p>
        )}
        {(due || m.lastUpdate) && (
          <p className={cx('mt-1.5 text-[12px]', overdue ? 'font-medium text-rejected' : 'text-muted')}>
            {due ? `Update by ${formatDate(due)}` : `Updated ${formatDate(m.lastUpdate!.at)}${m.lastUpdate!.by ? ` by ${m.lastUpdate!.by.name}` : ''}`}
          </p>
        )}
      </div>
      {canManage && (
        <div className="flex items-center gap-1">
          {due && (
            <Button onClick={onUpdated} busy={busy} aria-label={`Mark ${m.name} as updated`}>
              Mark as updated
            </Button>
          )}
          <Button variant="ghost" onClick={onRemove} disabled={busy} aria-label={`Remove ${m.name}`}>
            Remove
          </Button>
        </div>
      )}
    </li>
  );
}

function AddMaterialForm({ onClose, onAdded }: { onClose: () => void; onAdded: () => void }) {
  const projects = useApi<ProjectListItem[]>('/projects');
  const [chosenProject, setChosenProject] = useState('');
  const projectId = chosenProject || projects.data?.[0]?.id || '';
  const suggestions = useApi<string[]>(projectId ? `/materials/facts?projectId=${projectId}` : null);
  const [name, setName] = useState('');
  const [type, setType] = useState<MaterialType>('BROCHURE');
  const [department, setDepartment] = useState<Department>('MARKETING');
  const [url, setUrl] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [otherFact, setOtherFact] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const options = suggestions.data ?? [];
  const toggle = (fact: string) => setPicked((p) => (p.includes(fact) ? p.filter((x) => x !== fact) : [...p, fact]));

  async function submit(e: FormEvent) {
    e.preventDefault();
    const facts = [...picked, ...otherFact.split(',')].map((f) => f.trim()).filter(Boolean);
    const link = url.trim();
    if (!name.trim()) return setError('Enter a name.');
    if (link && !/^https?:\/\/\S+$/i.test(link)) return setError('Enter a link that starts with http:// or https://.');
    if (!facts.length) return setError('Choose or type at least one fact this material states.');
    setBusy(true);
    setError(null);
    try {
      await api('/materials', { method: 'POST', json: { projectId, name: name.trim(), type, department, url: link || null, facts } });
      onAdded();
    } catch (err) {
      setError(messageOf(err));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate aria-label="Add material" className="panel mb-5 px-5 py-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name">
          <TextInput value={name} onChange={(e) => setName(e.target.value)} maxLength={120} placeholder="Launch brochure" autoFocus />
        </Field>
        <Field label="Project">
          <select
            className={selectClass}
            value={projectId}
            onChange={(e) => {
              setChosenProject(e.target.value);
              setPicked([]);
            }}
          >
            {projects.data?.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Type">
          <select className={selectClass} value={type} onChange={(e) => setType(e.target.value as MaterialType)}>
            {Object.entries(materialTypeLabel).map(([v, label]) => (
              <option key={v} value={v}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Team that keeps it up to date">
          <select className={selectClass} value={department} onChange={(e) => setDepartment(e.target.value as Department)}>
            {Object.entries(departmentLabel).map(([v, label]) => (
              <option key={v} value={v}>
                {label}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <fieldset className="mt-4">
        <legend className="mb-1.5 text-[13px] font-medium">Facts it states</legend>
        {options.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-x-5 gap-y-1.5">
            {options.map((f) => (
              <label key={f} className="flex items-center gap-2 text-[13px]">
                <input type="checkbox" checked={picked.includes(f)} onChange={() => toggle(f)} className="accent-[var(--color-brand)]" />
                {f}
              </label>
            ))}
          </div>
        )}
        <TextInput
          value={otherFact}
          onChange={(e) => setOtherFact(e.target.value)}
          aria-label="Other facts, separated by commas"
          placeholder={options.length ? 'Other facts, separated by commas' : 'Entrance facade, Clubhouse area'}
        />
      </fieldset>
      <div className="mt-4">
        <Field label="Link (optional)">
          <TextInput type="url" value={url} onChange={(e) => setUrl(e.target.value)} maxLength={500} placeholder="https://" />
        </Field>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-[13px] text-rejected">
          {error}
        </p>
      )}
      <div className="mt-4 flex gap-2">
        <Button type="submit" variant="primary" busy={busy} disabled={!projectId}>
          Add material
        </Button>
        <Button type="button" variant="ghost" onClick={onClose} disabled={busy}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
