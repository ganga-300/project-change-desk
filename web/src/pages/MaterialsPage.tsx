import { Check, CircleCheck, Clock, ExternalLink, Files, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { useAuth } from '../auth/AuthContext';
import { Async, ChangeDiff, ConfirmDialog, IconTile, materialIcon, Modal, selectClass as select, Tabs } from '../components/app';
import { Badge, Button, cx, EmptyState, Field, PageHeader, TextInput } from '../components/ui';
import { useShell } from '../layout/ShellContext';
import { api, ApiError } from '../lib/api';
import { departmentLabel, formatDate, materialTypeLabel } from '../lib/format';
import type { Department, MaterialItem, MaterialType, ProjectListItem } from '../lib/types';
import { useApi } from '../lib/useApi';

const selectClass = `${select} w-full !text-[14px]`;
const messageOf = (e: unknown) => (e instanceof ApiError ? e.message : 'Something went wrong. Try again.');

/** The earliest due date of a material's open changes, or null when it is up to date. */
const dueAt = (m: MaterialItem) => (m.openFlags.length ? m.openFlags.map((f) => f.dueAt).sort()[0] : null);

export function MaterialsPage() {
  const { can } = useAuth();
  const { refreshCounts, notify } = useShell();
  const canManage = can('material:manage');
  const materials = useApi<MaterialItem[]>('/materials');
  const [show, setShow] = useState<'all' | 'outdated'>('all');
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<MaterialItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Most urgent first; up-to-date materials follow in name order.
  const items = useMemo(
    () => [...(materials.data ?? [])].sort((a, b) => (dueAt(a) ?? '9999').localeCompare(dueAt(b) ?? '9999') || a.name.localeCompare(b.name)),
    [materials.data],
  );
  const outdated = items.filter((m) => m.openFlags.length > 0);

  function refresh() {
    materials.reload();
    refreshCounts();
  }

  async function run(m: MaterialItem, done: string, action: () => Promise<unknown>) {
    setBusyId(m.id);
    setActionError(null);
    try {
      await action();
      notify(done);
    } catch (e) {
      setActionError(messageOf(e));
    } finally {
      setBusyId(null);
      refresh();
    }
  }

  const markUpdated = (m: MaterialItem) =>
    run(m, `${m.name} marked as updated`, () => api(`/materials/${m.id}/updated`, { method: 'POST', json: { flagIds: m.openFlags.map((f) => f.id) } }));

  const addButton = canManage && (
    <Button variant="primary" onClick={() => setAdding(true)}>
      <Plus aria-hidden size={16} /> Add material
    </Button>
  );

  return (
    <>
      <PageHeader
        title="Materials"
        description="Brochures, decks and pages that state project facts. An approved change flags the ones it makes outdated."
        actions={
          items.length > 0 && (
            <>
              <Tabs
                label="Show"
                value={show}
                onChange={setShow}
                tabs={[
                  { id: 'all', label: 'All', count: items.length },
                  { id: 'outdated', label: 'Needs update', count: outdated.length },
                ]}
              />
              {addButton}
            </>
          )
        }
      />
      {adding && (
        <Modal title="Add material" onClose={() => setAdding(false)} wide>
          <AddMaterialForm
            onClose={() => setAdding(false)}
            onAdded={(name) => {
              setAdding(false);
              notify(`${name} added`);
              refresh();
            }}
          />
        </Modal>
      )}
      {removing && (
        <ConfirmDialog
          title={`Remove ${removing.name}?`}
          confirmLabel="Remove"
          onClose={() => setRemoving(null)}
          onConfirm={() => {
            const m = removing;
            setRemoving(null);
            void run(m, `${m.name} removed`, () => api(`/materials/${m.id}`, { method: 'DELETE' }));
          }}
        >
          It leaves this list, and approved changes no longer flag it. The file or page itself is not affected.
        </ConfirmDialog>
      )}
      {actionError && (
        <p role="alert" className="mb-3 text-[13px] text-rejected">
          {actionError}
        </p>
      )}
      <div className="panel overflow-hidden">
        <Async
          state={materials}
          label="Loading materials"
          empty={(all) =>
            !all.length ? (
              <EmptyState icon={Files} title="No materials yet" action={addButton}>
                {canManage
                  ? 'Add your brochures, sales decks and web pages. When a fact they state changes, they show up here as needing an update.'
                  : 'Marketing has not added any brochures, sales decks or web pages yet.'}
              </EmptyState>
            ) : (
              show === 'outdated' && !outdated.length && <EmptyState icon={CircleCheck} title="Everything is up to date" />
            )
          }
        >
          {() => (
            <ul className="divide-y divide-line-soft">
              {(show === 'all' ? items : outdated).map((m) => (
                <MaterialRow key={m.id} m={m} canManage={canManage} busy={busyId === m.id} onUpdated={() => markUpdated(m)} onRemove={() => setRemoving(m)} />
              ))}
            </ul>
          )}
        </Async>
      </div>
    </>
  );
}

function MaterialRow({ m, canManage, busy, onUpdated, onRemove }: { m: MaterialItem; canManage: boolean; busy: boolean; onUpdated: () => void; onRemove: () => void }) {
  const due = dueAt(m);
  const overdue = due !== null && new Date(due) < new Date();
  return (
    <li className="flex flex-wrap items-start gap-x-4 gap-y-3 px-5 py-4">
      <IconTile icon={materialIcon[m.type]} tone={overdue ? 'rejected' : due ? 'pending' : 'neutral'} />
      <div className="min-w-0 flex-1 basis-[220px]">
        <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="text-[15px] font-semibold">{m.name}</span>
          {due ? <Badge tone={overdue ? 'rejected' : 'pending'}>{overdue ? 'Overdue' : 'Needs update'}</Badge> : <Badge tone="approved">Up to date</Badge>}
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[13px] text-muted">
          {materialTypeLabel[m.type]} for {m.project.name}, kept by {departmentLabel[m.department]}
          {m.url && (
            <a href={m.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-brand hover:underline">
              Open <ExternalLink aria-hidden size={12} />
              <span className="sr-only">{m.name} in a new tab</span>
            </a>
          )}
        </p>
        {due ? (
          <ul className="mt-3 space-y-2">
            {m.openFlags.map((f) => (
              <li key={f.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
                <span className="font-medium">{f.change.field}</span>
                <ChangeDiff oldValue={f.change.oldValue} newValue={f.change.newValue} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span className="sr-only">States:</span>
            {m.facts.map((f) => (
              <span key={f} className="rounded-md bg-line-soft px-1.5 py-0.5 text-[12px] text-muted">
                {f}
              </span>
            ))}
          </p>
        )}
        {(due || m.lastUpdate) && (
          <p className={cx('mt-2.5 flex items-center gap-1.5 text-[12px]', overdue ? 'font-medium text-rejected' : 'text-muted')}>
            <Clock aria-hidden size={13} />
            {due ? `Update by ${formatDate(due)}` : `Updated ${formatDate(m.lastUpdate!.at)}${m.lastUpdate!.by ? ` by ${m.lastUpdate!.by.name}` : ''}`}
          </p>
        )}
      </div>
      {canManage && (
        <div className="flex items-center gap-1">
          {due && (
            <Button onClick={onUpdated} busy={busy} aria-label={`Mark ${m.name} as updated`}>
              {!busy && <Check aria-hidden size={15} />} Mark as updated
            </Button>
          )}
          <Button variant="ghost" onClick={onRemove} disabled={busy} aria-label={`Remove ${m.name}`} title="Remove" className="w-9 !px-0">
            <Trash2 aria-hidden size={15} />
          </Button>
        </div>
      )}
    </li>
  );
}

function AddMaterialForm({ onClose, onAdded }: { onClose: () => void; onAdded: (name: string) => void }) {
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
      onAdded(name.trim());
    } catch (err) {
      setError(messageOf(err));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate aria-label="Add material" className="mt-4">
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
      <div className="mt-6 flex justify-end gap-2">
        <Button type="button" onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" busy={busy} disabled={!projectId}>
          Add material
        </Button>
      </div>
    </form>
  );
}
