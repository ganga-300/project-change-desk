import { ArrowRight, BookOpen, FileText, Globe, Image, Megaphone, PencilRuler, Presentation, Handshake, ChevronRight, type LucideIcon } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { Link } from 'react-router';
import { departmentLabel, formatDateTime, formatRelative } from '../lib/format';
import type { Department, MaterialType } from '../lib/types';
import { Button, cx, ErrorBlock, LoadingBlock } from './ui';

/** Building blocks for the signed-in screens. */

export const linkButton = {
  primary:
    'inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-[var(--radius-md)] bg-brand px-3.5 text-[13px] font-medium text-white hover:brightness-110',
  secondary:
    'inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-[var(--radius-md)] border border-line bg-surface px-3 text-[13px] font-medium hover:bg-paper',
};
export const selectClass = 'h-9 rounded-[var(--radius-md)] border border-line bg-surface px-2.5 text-[13px]';

export const departmentIcon: Record<Department, LucideIcon> = { DESIGN: PencilRuler, MARKETING: Megaphone, SALES: Handshake };
export const materialIcon: Record<MaterialType, LucideIcon> = {
  BROCHURE: BookOpen,
  SALES_DECK: Presentation,
  WEB_PAGE: Globe,
  RENDER: Image,
  OTHER: FileText,
};

const iconTone = {
  brand: 'bg-[var(--color-tint)] text-brand',
  pending: 'bg-pending-bg text-pending',
  approved: 'bg-approved-bg text-approved',
  rejected: 'bg-rejected-bg text-rejected',
  neutral: 'bg-line-soft text-muted',
};
export type IconTone = keyof typeof iconTone;

const solidTone: Record<IconTone, string> = {
  brand: 'bg-brand text-white',
  pending: 'bg-pending text-white',
  approved: 'bg-approved text-white',
  rejected: 'bg-rejected text-white',
  neutral: 'bg-muted text-white',
};

export function IconTile({ icon: Icon, tone = 'brand', size = 'md', solid }: { icon: LucideIcon; tone?: IconTone; size?: 'sm' | 'md'; solid?: boolean }) {
  return (
    <span aria-hidden className={cx('grid shrink-0 place-items-center rounded-lg', size === 'sm' ? 'h-7 w-7' : 'h-9 w-9', (solid ? solidTone : iconTone)[tone])}>
      <Icon size={size === 'sm' ? 14 : 18} />
    </span>
  );
}

export function Card({ title, icon: Icon, link, aside, children }: { title: string; icon?: LucideIcon; link?: { to: string; label: string }; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="panel min-w-0 overflow-hidden">
      <header className="flex min-h-[52px] items-center justify-between gap-3 border-b border-line-soft px-5 py-2.5">
        <h2 className="flex items-center gap-2 text-[15px]">
          {Icon && <Icon aria-hidden size={16} className="text-muted" />}
          {title}
        </h2>
        {aside}
        {link && (
          <Link to={link.to} className="inline-flex items-center gap-0.5 rounded text-[13px] font-medium text-brand hover:underline">
            {link.label} <ChevronRight aria-hidden size={14} />
          </Link>
        )}
      </header>
      {children}
    </section>
  );
}

export interface Loaded<T> {
  data: T | null;
  error: Error | null;
  loading: boolean;
  reload: () => void;
}

/** Loading, error and empty handling shared by every list. */
export function Async<T>({ state, label, empty, children }: { state: Loaded<T>; label?: string; empty: (d: T) => ReactNode; children: (d: T) => ReactNode }) {
  if (state.loading && !state.data) return <LoadingBlock label={label} />;
  if (state.error) {
    return (
      <div className="p-4">
        <ErrorBlock error={state.error} onRetry={state.reload} />
      </div>
    );
  }
  if (!state.data) return null;
  return <>{empty(state.data) || children(state.data)}</>;
}

/** Previous and new value side by side. Struck-through and bold back up the colours. */
export function ChangeDiff({ oldValue, newValue }: { oldValue: string | null; newValue: string | null }) {
  return (
    <span className="inline-flex max-w-full flex-wrap items-center gap-1.5 text-[13px]">
      {oldValue ? (
        <del className="rounded-md bg-rejected-bg px-1.5 py-0.5 text-rejected" aria-label={`Previous: ${oldValue}`}>
          {oldValue}
        </del>
      ) : (
        <span className="rounded-md bg-line-soft px-1.5 py-0.5 text-muted">Not stated</span>
      )}
      <ArrowRight aria-hidden size={14} className="shrink-0 text-faint" />
      {newValue ? (
        <ins className="rounded-md bg-approved-bg px-1.5 py-0.5 font-semibold text-approved no-underline" aria-label={`New: ${newValue}`}>
          {newValue}
        </ins>
      ) : (
        <span className="rounded-md bg-line-soft px-1.5 py-0.5 text-muted">Removed</span>
      )}
    </span>
  );
}

export function DepartmentChips({ departments }: { departments: Department[] }) {
  return (
    <span className="inline-flex flex-wrap gap-1.5">
      {departments.map((d) => {
        const Icon = departmentIcon[d];
        return (
          <span key={d} className="inline-flex items-center gap-1 rounded-md border border-line px-1.5 py-0.5 text-[12px] text-muted">
            <Icon aria-hidden size={12} /> {departmentLabel[d]}
          </span>
        );
      })}
    </span>
  );
}

export function When({ iso }: { iso: string }) {
  return (
    <time dateTime={iso} title={formatDateTime(iso)} className="whitespace-nowrap">
      {formatRelative(iso)}
    </time>
  );
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  const initials = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return (
    <span aria-hidden className={cx('grid h-8 w-8 shrink-0 place-items-center rounded-full text-[12px] font-semibold', className ?? 'bg-[var(--color-tint)] text-brand')}>
      {initials}
    </span>
  );
}

/** How much of a revision has been decided, split into approved and rejected. */
export function DecisionProgress({ total, approved, rejected }: { total: number; approved: number; rejected: number }) {
  const done = approved + rejected;
  return (
    <div className="min-w-0">
      <div className="flex h-1.5 gap-0.5 overflow-hidden rounded-full bg-line-soft" role="img" aria-label={`${done} of ${total} changes decided`}>
        {approved > 0 && <span className="bg-approved" style={{ width: `${(approved / total) * 100}%` }} />}
        {rejected > 0 && <span className="bg-rejected" style={{ width: `${(rejected / total) * 100}%` }} />}
      </div>
      <p className="mt-1.5 text-[12px] text-muted">
        {done} of {total} decided
      </p>
    </div>
  );
}

export function Tabs<T extends string>({ value, onChange, tabs, label }: { value: T; onChange: (v: T) => void; tabs: { id: T; label: string; count?: number }[]; label: string }) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-lg bg-line-soft p-0.5">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          aria-pressed={value === t.id}
          onClick={() => onChange(t.id)}
          className={cx(
            'inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md px-3 text-[13px] font-medium',
            value === t.id ? 'bg-surface text-ink shadow-[0_1px_2px_rgba(21,32,43,0.14)]' : 'text-muted hover:text-ink',
          )}
        >
          {t.label}
          {t.count !== undefined && <span className="text-[12px] text-muted">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

/** Native modal: focus is trapped and Escape closes it. */
export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className={cx('m-auto max-h-[calc(100dvh-32px)] w-[calc(100%-32px)] overflow-y-auto rounded-2xl bg-surface p-6 shadow-2xl', wide ? 'max-w-[620px]' : 'max-w-[420px]')}
    >
      <h2 className="text-[18px]">{title}</h2>
      {children}
    </dialog>
  );
}

export function ConfirmDialog({ title, children, confirmLabel, onConfirm, onClose }: { title: string; children: ReactNode; confirmLabel: string; onConfirm: () => void; onClose: () => void }) {
  return (
    <Modal title={title} onClose={onClose}>
      <div className="mt-2 text-[14px] text-muted">{children}</div>
      <div className="mt-5 flex justify-end gap-2">
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="reject" onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
