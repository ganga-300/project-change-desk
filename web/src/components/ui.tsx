import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react';
import { CircleAlert, CircleCheck, Clock, Inbox, RotateCcw, type LucideIcon } from 'lucide-react';
import type { ApiError } from '../lib/api';

const cx = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ');

type ButtonVariant = 'primary' | 'secondary' | 'approve' | 'reject' | 'ghost';

const buttonStyles: Record<ButtonVariant, string> = {
  primary: 'bg-brand text-white border-brand hover:brightness-110',
  secondary: 'bg-surface text-ink border-line hover:bg-paper',
  approve: 'bg-approved text-white border-approved hover:brightness-110',
  reject: 'bg-surface text-rejected border-rejected/50 hover:bg-rejected-bg',
  ghost: 'bg-transparent text-muted border-transparent hover:text-ink hover:bg-line-soft',
};

export function Button({
  variant = 'secondary',
  busy = false,
  className,
  children,
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; busy?: boolean }) {
  return (
    <button
      {...props}
      disabled={disabled || busy}
      className={cx(
        'inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-[var(--radius-md)] border px-3 text-[13px] font-medium transition-[filter,background-color] disabled:cursor-not-allowed disabled:opacity-50',
        buttonStyles[variant],
        className,
      )}
    >
      {busy && <Spinner size={12} />}
      {children}
    </button>
  );
}

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[13px] font-medium">{label}</span>
      {children}
      {error ? (
        <span className="mt-1 block text-[12px] text-rejected">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-[12px] text-muted">{hint}</span>
      ) : null}
    </label>
  );
}

const inputClass =
  'block w-full rounded-[var(--radius-md)] border border-line bg-surface px-2.5 text-[14px] placeholder:text-faint focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/25';

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cx(inputClass, 'h-9', props.className)} />;
}

export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cx(inputClass, 'py-2', props.className)} />;
}

export type Tone = 'neutral' | 'pending' | 'approved' | 'rejected' | 'inferred' | 'brand';

const toneStyles: Record<Tone, string> = {
  neutral: 'bg-line-soft text-muted',
  pending: 'bg-pending-bg text-pending',
  approved: 'bg-approved-bg text-approved',
  rejected: 'bg-rejected-bg text-rejected',
  inferred: 'bg-inferred-bg text-inferred',
  brand: 'bg-brand text-white',
};

/** Status pill. The leading square doubles the colour cue with shape for colour-blind users. */
export function Badge({ tone = 'neutral', children, title }: { tone?: Tone; children: ReactNode; title?: string }) {
  return (
    <span
      title={title}
      className={cx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-sm)] px-1.5 py-0.5 text-[12px] font-medium', toneStyles[tone])}
    >
      <span aria-hidden className="badge-dot h-1.5 w-1.5 rounded-[1px] bg-current" />
      {children}
    </span>
  );
}

export function Spinner({ size = 16 }: { size?: number }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      style={{ width: size, height: size }}
      className="inline-block animate-spin rounded-full border-2 border-current border-r-transparent opacity-70"
    />
  );
}

/** Placeholder rows in the shape of the content that is loading. */
export function LoadingBlock({ label = 'Loading', rows = 3 }: { label?: string; rows?: number }) {
  return (
    <div role="status" className="space-y-3 p-4">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} aria-hidden className="flex items-center gap-3">
          <div className="skeleton h-9 w-9 shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-3 w-2/5" />
            <div className="skeleton h-3 w-3/4" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ErrorBlock({ error, onRetry }: { error: ApiError | Error; onRetry?: () => void }) {
  const status = 'status' in error ? error.status : undefined;
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-rejected/25 bg-rejected-bg px-4 py-3">
      <CircleAlert aria-hidden size={18} className="shrink-0 text-rejected" />
      <div className="min-w-0 flex-1">
        <p className="font-medium text-rejected">{error.message}</p>
        {status === 404 && <p className="mt-0.5 text-[13px] text-muted">It may not exist, or it belongs to another organisation.</p>}
      </div>
      {onRetry && status !== 403 && status !== 404 && (
        <Button onClick={onRetry}>
          <RotateCcw aria-hidden size={14} /> Try again
        </Button>
      )}
    </div>
  );
}

export function EmptyState({ title, children, action, icon: Icon = Inbox }: { title: string; children?: ReactNode; action?: ReactNode; icon?: LucideIcon }) {
  return (
    <div className="px-6 py-12 text-center">
      <span className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-xl bg-[var(--color-tint)] text-brand">
        <Icon aria-hidden size={20} />
      </span>
      <p className="text-[15px] font-semibold">{title}</p>
      {children && <div className="mx-auto mt-1 max-w-md text-[13px] text-muted">{children}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="text-[24px] leading-tight tracking-[-0.02em]">{title}</h1>
        {description && <div className="mt-1 max-w-[70ch] text-[14px] text-muted">{description}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

const noticeStyles = {
  pending: { box: 'border-pending/25 bg-pending-bg', icon: 'text-pending', Icon: Clock },
  approved: { box: 'border-approved/25 bg-approved-bg', icon: 'text-approved', Icon: CircleCheck },
  rejected: { box: 'border-rejected/25 bg-rejected-bg', icon: 'text-rejected', Icon: CircleAlert },
};

export function Notice({ tone, children }: { tone: keyof typeof noticeStyles; children: ReactNode }) {
  const { box, icon, Icon } = noticeStyles[tone];
  return (
    <div className={cx('flex gap-3 rounded-xl border px-4 py-3 text-[13px]', box)}>
      <Icon aria-hidden size={18} className={cx('mt-px shrink-0', icon)} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export { cx };
