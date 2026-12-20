export function formatCurrency(amount) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDate(dateStr, options = { day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!dateStr) return '—';
  const raw = String(dateStr).slice(0, 10);
  const d = new Date(`${raw}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString('en-IN', { ...options, timeZone: 'UTC' });
}

export function formatDuration(minutes) {
  const mins = Number(minutes || 0);
  if (mins < 60) return `${mins} min`;
  const hrs = mins / 60;
  return Number.isInteger(hrs) ? `${hrs} hr` : `${hrs.toFixed(1)} hr`;
}

export function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SE';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function formatRelativeTime(dateInput) {
  if (!dateInput) return '';
  const diff = Date.now() - new Date(dateInput).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateInput).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export const ROLE_LABELS = {
  CUSTOMER: 'Customer',
  SERVICE_PROVIDER: 'Service Provider',
  ADMIN: 'Admin',
};

export const ROLE_HOME = {
  CUSTOMER: '/customer',
  SERVICE_PROVIDER: '/provider',
  ADMIN: '/admin',
};

export const STATUS_META = {
  REQUESTED: { label: 'Requested', badge: 'bg-blue-50 text-blue-700 border-blue-200', dot: 'bg-blue-500' },
  ACCEPTED: { label: 'Accepted', badge: 'bg-cyan-50 text-cyan-700 border-cyan-200', dot: 'bg-cyanaccent' },
  IN_PROGRESS: { label: 'In Progress', badge: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500' },
  COMPLETED: { label: 'Completed', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
  REJECTED: { label: 'Rejected', badge: 'bg-rose-50 text-rose-700 border-rose-200', dot: 'bg-rose-500' },
  CANCELLED: { label: 'Cancelled', badge: 'bg-slate-100 text-slate-600 border-slate-200', dot: 'bg-slate-400' },
};

export const APPROVAL_META = {
  PENDING: { label: 'Pending Review', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
  APPROVED: { label: 'Approved', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  REJECTED: { label: 'Rejected', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
};

export const BENGALURU_AREAS = [
  'Indiranagar',
  'Koramangala',
  'HSR Layout',
  'Whitefield',
  'Jayanagar',
  'BTM Layout',
  'JP Nagar',
  'Marathahalli',
  'Bellandur',
  'Sadashivanagar',
];
