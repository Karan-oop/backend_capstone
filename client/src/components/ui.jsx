import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ImageOff, Loader2, Star, AlertTriangle } from 'lucide-react';

export function Spinner({ className = 'size-5' }) {
  return <Loader2 className={`animate-spin ${className}`} aria-hidden />;
}

export function PageLoader({ label = 'Loading…' }) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-muted" role="status">
      <Spinner className="size-7" />
      <span className="text-sm">{label}</span>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, message, action }) {
  return (
    <div className="card flex flex-col items-center px-6 py-16 text-center">
      {Icon && (
        <div className="mb-4 grid size-14 place-items-center rounded-2xl bg-accent-soft text-accent">
          <Icon className="size-6" />
        </div>
      )}
      <h3 className="text-xl font-bold">{title}</h3>
      {message && <p className="mt-1 max-w-sm text-sm text-muted">{message}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="card flex flex-col items-center px-6 py-14 text-center">
      <AlertTriangle className="mb-3 size-8 text-accent" />
      <p className="font-semibold">Couldn’t load this</p>
      <p className="mt-1 text-sm text-muted">{message}</p>
      {onRetry && <button onClick={onRetry} className="btn-outline mt-5">Try again</button>}
    </div>
  );
}

export function Pagination({ page, pages, onChange }) {
  if (!pages || pages <= 1) return null;
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
  return (
    <nav className="mt-10 flex items-center justify-center gap-1.5" aria-label="Pagination">
      <button className="btn-outline btn-sm" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page">
        <ChevronLeft className="size-4" />
      </button>
      {nums.map((n, i) => (
        <span key={n} className="flex items-center gap-1.5">
          {i > 0 && n - nums[i - 1] > 1 && <span className="px-1 text-muted">…</span>}
          <button
            onClick={() => onChange(n)}
            aria-current={n === page ? 'page' : undefined}
            className={`grid size-9 cursor-pointer place-items-center rounded-full text-sm font-semibold ${n === page ? 'bg-ink text-cream' : 'hover:bg-sand'}`}
          >
            {n}
          </button>
        </span>
      ))}
      <button className="btn-outline btn-sm" disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Next page">
        <ChevronRight className="size-4" />
      </button>
    </nav>
  );
}

export function Stars({ value = 0, size = 'size-3.5', onChange }) {
  return (
    <div className="flex items-center gap-0.5" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const icon = <Star className={`${size} ${n <= Math.round(value) ? 'fill-accent text-accent' : 'text-line'}`} />;
        return onChange ? (
          <button key={n} type="button" onClick={() => onChange(n)} className="cursor-pointer p-0.5" aria-label={`${n} star`}>
            {icon}
          </button>
        ) : (
          <span key={n}>{icon}</span>
        );
      })}
    </div>
  );
}

const STATUS_STYLES = {
  Placed: 'bg-sky-100 text-sky-800',
  Confirmed: 'bg-indigo-100 text-indigo-800',
  Shipped: 'bg-amber-100 text-amber-800',
  Delivered: 'bg-emerald-100 text-emerald-800',
  Cancelled: 'bg-zinc-200 text-zinc-700',
  Paid: 'bg-emerald-100 text-emerald-800',
  Pending: 'bg-amber-100 text-amber-800',
  Failed: 'bg-red-100 text-red-700',
  Refunded: 'bg-zinc-200 text-zinc-700',
  active: 'bg-emerald-100 text-emerald-800',
  draft: 'bg-zinc-200 text-zinc-700',
  admin: 'bg-ink text-cream',
  customer: 'bg-sand text-ink',
};

export function Badge({ children, tone }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[tone ?? children] || 'bg-sand text-ink'}`}>
      {children}
    </span>
  );
}

/** Labelled input with inline error. Pass `as="textarea"` or `as="select"` for other controls. */
export function Field({ label, error, as: Tag = 'input', className = '', id, hint, children, ...props }) {
  const fid = id || props.name;
  return (
    <div className={className}>
      {label && <label htmlFor={fid} className="label">{label}</label>}
      <Tag
        id={fid}
        className={`input ${error ? 'input-error' : ''} ${Tag === 'textarea' ? 'min-h-28 resize-y' : ''}`}
        aria-invalid={!!error}
        aria-describedby={error ? `${fid}-err` : undefined}
        {...props}
      >
        {children}
      </Tag>
      {error ? <p id={`${fid}-err`} className="field-error">{error}</p> : hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

/** Image with a neutral fallback if the URL fails to load. */
export function ProductImage({ src, alt, className = '' }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => { setFailed(false); }, [src]);
  if (!src || failed) {
    return (
      <div className={`grid place-items-center bg-sand text-muted ${className}`}>
        <ImageOff className="size-6" />
      </div>
    );
  }
  return <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} className={`object-cover ${className}`} />;
}

/** Modal confirmation used before destructive actions. */
export function ConfirmDialog({ open, title, message, confirmLabel = 'Delete', tone = 'danger', busy, onConfirm, onCancel }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4 backdrop-blur-sm" onClick={onCancel}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" className="card w-full max-w-sm p-6" onClick={(e) => e.stopPropagation()}>
        <h3 id="confirm-title" className="text-lg font-bold">{title}</h3>
        <p className="mt-2 text-sm text-muted">{message}</p>
        <div className="mt-6 flex justify-end gap-2">
          <button className="btn-ghost" onClick={onCancel} disabled={busy}>Cancel</button>
          <button className={tone === 'danger' ? 'btn-danger' : 'btn-primary'} onClick={onConfirm} disabled={busy} autoFocus>
            {busy && <Spinner className="size-4" />} {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function SectionHeading({ eyebrow, title, action }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-accent">{eyebrow}</p>}
        <h2 className="text-3xl font-extrabold sm:text-4xl">{title}</h2>
      </div>
      {action}
    </div>
  );
}
