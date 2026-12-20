import { AlertCircle, Inbox, Loader2 } from 'lucide-react';
import { STATUS_META, APPROVAL_META } from '../utils/formatters';

export function StatusBadge({ status, className = '' }) {
  const meta = STATUS_META[status] || {
    label: status,
    badge: 'bg-slate-100 text-slate-600 border-slate-200',
    dot: 'bg-slate-400',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badge} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

export function ApprovalBadge({ status }) {
  const meta = APPROVAL_META[status] || APPROVAL_META.PENDING;
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badge}`}>
      {meta.label}
    </span>
  );
}

export function LoadingState({ message = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-ink-secondary">
      <Loader2 className="h-7 w-7 animate-spin text-brand" />
      <p className="mt-3 text-sm font-medium">{message}</p>
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <div className="card flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-light text-brand">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-ink">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm text-ink-secondary">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ message = 'Could not load data.', onRetry }) {
  return (
    <div className="rounded-2xl border border-rose-200 bg-rose-50/60 px-6 py-10 text-center">
      <AlertCircle className="mx-auto h-7 w-7 text-rose-500" />
      <p className="mt-3 text-sm font-semibold text-rose-900">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="btn-secondary mt-4 text-xs">
          Try again
        </button>
      )}
    </div>
  );
}

export function Pagination({ meta, onPageChange }) {
  if (!meta || meta.totalPages <= 1) return null;
  return (
    <div className="mt-6 flex items-center justify-between gap-4 border-t border-surface-border pt-4 text-sm">
      <span className="text-ink-secondary">
        Page <strong className="text-ink">{meta.page}</strong> of <strong className="text-ink">{meta.totalPages}</strong>{' '}
        ({meta.total} total)
      </span>
      <div className="flex items-center gap-2">
        <button
          onClick={() => onPageChange(meta.page - 1)}
          disabled={!meta.hasPrev}
          className="btn-secondary px-4 py-1.5 text-xs"
        >
          Previous
        </button>
        <button
          onClick={() => onPageChange(meta.page + 1)}
          disabled={!meta.hasNext}
          className="btn-secondary px-4 py-1.5 text-xs"
        >
          Next
        </button>
      </div>
    </div>
  );
}

export function Modal({ open, title, onClose, children, maxWidth = 'max-w-lg' }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4 backdrop-blur-[2px]">
      <div className={`w-full ${maxWidth} rounded-2xl bg-white p-6 shadow-soft max-h-[90vh] overflow-y-auto`}>
        <div className="mb-4 flex items-center justify-between gap-4">
          <h3 className="text-lg font-bold text-navy">{title}</h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-ink-muted hover:bg-surface-muted hover:text-ink"
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
