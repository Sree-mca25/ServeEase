import { useState, useEffect, useCallback } from 'react';
import { Check, ClipboardList, Loader2, Play, X } from 'lucide-react';
import { ProviderLayout } from './ProviderLayout';
import { LoadingState, EmptyState, ErrorState, StatusBadge, Modal } from '../../components/UIStates';
import { useToast } from '../../context/ToastContext';
import api, { getApiError } from '../../api/client';
import { formatCurrency, formatDate } from '../../utils/formatters';

export function ProviderBookingsPage({ mode = 'requests' }) {
  const toast = useToast();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const config =
    mode === 'requests'
      ? { title: 'Booking requests', subtitle: 'Review and accept or reject new customer requests.', status: 'REQUESTED' }
      : mode === 'active'
      ? { title: 'Active jobs', subtitle: 'Start accepted visits and mark finished work Completed.', status: 'ACCEPTED,IN_PROGRESS' }
      : { title: 'Completed jobs', subtitle: 'History of finished customer visits.', status: 'COMPLETED' };

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/bookings', { params: { status: config.status, limit: 30 } });
      setBookings(res.data?.data || []);
    } catch (err) {
      setError(getApiError(err, 'Could not load bookings.'));
    } finally {
      setLoading(false);
    }
  }, [config.status]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAccept = async (id) => {
    setBusyId(id);
    try {
      await api.patch(`/bookings/${id}/accept`);
      toast.success('Booking accepted! Slot is now reserved.');
      await load();
    } catch (err) {
      toast.error(getApiError(err, 'Could not accept booking (slot conflict).'));
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async () => {
    if (!rejectTarget) return;
    setBusyId(rejectTarget.id);
    try {
      await api.patch(`/bookings/${rejectTarget.id}/reject`, { reason: rejectReason });
      toast.success('Booking rejected.');
      setRejectTarget(null);
      setRejectReason('');
      await load();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleStatus = async (id, nextStatus) => {
    setBusyId(id);
    try {
      await api.patch(`/bookings/${id}/status`, { status: nextStatus });
      toast.success(nextStatus === 'IN_PROGRESS' ? 'Job marked In Progress.' : 'Job marked Completed!');
      await load();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <ProviderLayout title={config.title}>
      <div className="mb-6">
        <h2 className="text-2xl font-extrabold tracking-tight text-navy">{config.title}</h2>
        <p className="mt-1 text-sm text-ink-secondary">{config.subtitle}</p>
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : bookings.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No bookings here" description="Bookings matching this stage will appear here automatically." />
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div key={b.id} className="card p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono text-ink-muted">{b.bookingCode}</span>
                    <StatusBadge status={b.status} />
                  </div>
                  <h3 className="mt-1.5 text-base font-bold text-navy">{b.service?.title}</h3>
                  <p className="text-sm text-ink-secondary">
                    Customer: <strong className="text-ink">{b.customer?.name}</strong>
                    {b.customer?.phone ? ` (${b.customer.phone})` : ''}
                  </p>
                  <p className="mt-1 text-xs text-ink-secondary">
                    {formatDate(b.scheduledDate)} • {b.startTime}–{b.endTime} • {b.address}
                  </p>
                  {b.notes && (
                    <p className="mt-2 rounded-lg bg-surface-bg px-3 py-2 text-xs text-ink-secondary">
                      <strong>Notes:</strong> {b.notes}
                    </p>
                  )}
                </div>
                <span className="text-lg font-extrabold text-navy">{formatCurrency(b.price)}</span>
              </div>

              {b.status === 'REQUESTED' && (
                <div className="flex flex-wrap gap-2 border-t border-surface-border pt-3">
                  <button
                    disabled={busyId === b.id}
                    onClick={() => handleAccept(b.id)}
                    className="btn-primary px-4 py-2 text-xs"
                  >
                    {busyId === b.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                    Accept
                  </button>
                  <button
                    disabled={busyId === b.id}
                    onClick={() => setRejectTarget(b)}
                    className="btn-danger px-4 py-2 text-xs"
                  >
                    <X className="h-3.5 w-3.5" /> Reject
                  </button>
                </div>
              )}

              {b.status === 'ACCEPTED' && (
                <div className="flex flex-wrap gap-2 border-t border-surface-border pt-3">
                  <button
                    disabled={busyId === b.id}
                    onClick={() => handleStatus(b.id, 'IN_PROGRESS')}
                    className="btn-primary px-4 py-2 text-xs"
                  >
                    {busyId === b.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
                    Start job (Mark In Progress)
                  </button>
                </div>
              )}

              {b.status === 'IN_PROGRESS' && (
                <div className="flex flex-wrap gap-2 border-t border-surface-border pt-3">
                  <button
                    disabled={busyId === b.id}
                    onClick={() => handleStatus(b.id, 'COMPLETED')}
                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {busyId === b.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                    Mark completed
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal open={Boolean(rejectTarget)} title="Reject booking request" onClose={() => setRejectTarget(null)}>
        <p className="text-sm text-ink-secondary">
          Let the customer know briefly why you cannot accept <strong>{rejectTarget?.service?.title}</strong>.
        </p>
        <textarea
          rows={3}
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          placeholder="e.g. Outside working hours or fully booked."
          className="input-field mt-4"
        />
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={() => setRejectTarget(null)} className="btn-secondary">Cancel</button>
          <button onClick={handleReject} disabled={Boolean(busyId)} className="btn-danger">
            Confirm reject
          </button>
        </div>
      </Modal>
    </ProviderLayout>
  );
}
