import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';
import { CustomerLayout } from './CustomerLayout';
import { LoadingState, EmptyState, ErrorState, StatusBadge, Pagination } from '../../components/UIStates';
import api, { getApiError } from '../../api/client';
import { formatCurrency, formatDate } from '../../utils/formatters';

const TABS = [
  { key: 'ALL', label: 'All Bookings' },
  { key: 'REQUESTED', label: 'Requested' },
  { key: 'ACCEPTED', label: 'Accepted' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'COMPLETED', label: 'Completed' },
  { key: 'CANCELLED', label: 'Cancelled' },
];

export function CustomerBookingsPage({ historyOnly = false }) {
  const [tab, setTab] = useState(historyOnly ? 'COMPLETED,REJECTED,CANCELLED' : 'ALL');
  const [bookings, setBookings] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 10 };
      if (tab !== 'ALL') params.status = tab;
      const res = await api.get('/bookings', { params });
      setBookings(res.data?.data || []);
      setMeta(res.data?.meta || null);
    } catch (err) {
      setError(getApiError(err, 'Could not load bookings.'));
    } finally {
      setLoading(false);
    }
  }, [page, tab]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <CustomerLayout title={historyOnly ? 'Booking history' : 'My bookings'}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-navy">
            {historyOnly ? 'Booking history' : 'My bookings'}
          </h2>
          <p className="mt-1 text-sm text-ink-secondary">
            {historyOnly
              ? 'Past completed, cancelled, and rejected service visits.'
              : 'Track active requests and manage upcoming appointments.'}
          </p>
        </div>
        <Link to="/customer/browse" className="btn-primary text-xs sm:text-sm">
          Book a service
        </Link>
      </div>

      {!historyOnly && (
        <div className="mb-6 flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => {
                setTab(t.key);
                setPage(1);
              }}
              className={`rounded-full px-4 py-1.5 text-xs sm:text-sm font-medium transition ${
                tab === t.key
                  ? 'bg-navy text-white'
                  : 'border border-surface-border bg-white text-ink-secondary hover:text-navy'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <LoadingState message="Loading bookings..." />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No bookings found"
          description="You don’t have any bookings under this filter yet."
          action={
            <Link to="/customer/browse" className="btn-primary">
              Browse services
            </Link>
          }
        />
      ) : (
        <>
          <div className="space-y-3">
            {bookings.map((b) => (
              <div
                key={b.id}
                className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-xs font-mono text-ink-muted">{b.bookingCode}</span>
                    <StatusBadge status={b.status} />
                  </div>
                  <h3 className="mt-1.5 text-base font-bold text-navy">{b.service?.title}</h3>
                  <p className="mt-0.5 text-xs text-ink-secondary sm:text-sm">
                    {b.provider?.businessName} • {formatDate(b.scheduledDate)} • {b.startTime}–{b.endTime}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-4 sm:justify-end shrink-0">
                  <span className="text-base font-bold text-navy">{formatCurrency(b.price)}</span>
                  <Link
                    to={`/customer/bookings/${b.id}`}
                    className="btn-navy px-4 py-2 text-xs"
                  >
                    View details
                  </Link>
                </div>
              </div>
            ))}
          </div>
          <Pagination meta={meta} onPageChange={setPage} />
        </>
      )}
    </CustomerLayout>
  );
}
