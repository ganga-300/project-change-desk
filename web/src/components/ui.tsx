import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react';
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
        'inline-flex h-8 items-center justify-center gap-2 rounded-[var(--radius-md)] border px-3 text-[13px] font-medium transition-[filter,background-color] disabled:cursor-not-allowed disabled:opacity-50',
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
  'block w-full rounded-[var(--radius-md)] border border-line bg-surface px-2.5 text-[14px] placeholder:text-faint focus:border-brand focus:outline-none';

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
      <span aria-hidden className="h-1.5 w-1.5 rounded-[1px] bg-current" />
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

export function LoadingBlock({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex items-center gap-2 px-1 py-8 text-muted">
      <Spinner /> {label}
    </div>
  );
}

export function ErrorBlock({ error, onRetry }: { error: ApiError | Error; onRetry?: () => void }) {
  return (
    <div className="panel flex items-start justify-between gap-4 border-rejected/40 px-4 py-3">
      <div>
        <p className="font-medium text-rejected">{error.message}</p>
        {'status' in error && error.status === 404 && (
          <p className="mt-0.5 text-[13px] text-muted">It may not exist, or it belongs to another organisation.</p>
        )}
      </div>
      {onRetry && !('status' in error && (error.status === 403 || error.status === 404)) && (
        <Button onClick={onRetry} variant="secondary">
          Try again
        </Button>
      )}
    </div>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="panel px-6 py-10 text-center">
      <p className="font-medium">{title}</p>
      {children && <div className="mx-auto mt-1 max-w-md text-[13px] text-muted">{children}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
      <div className="min-w-0">
        <h1 className="text-[20px] leading-tight">{title}</h1>
        {description && <div className="mt-1 text-[13px] text-muted">{description}</div>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Notice({ tone, children }: { tone: 'pending' | 'approved' | 'rejected' | 'inferred'; children: ReactNode }) {
  const border = { pending: 'border-l-pending', approved: 'border-l-approved', rejected: 'border-l-rejected', inferred: 'border-l-inferred' }[tone];
  return <div className={cx('panel border-l-[3px] px-4 py-3 text-[13px]', border)}>{children}</div>;
}

export { cx };
