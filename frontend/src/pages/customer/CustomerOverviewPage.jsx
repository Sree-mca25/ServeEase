import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarCheck, Check, Circle } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { CustomerLayout } from './CustomerLayout';
import { LoadingState, ErrorState, EmptyState, StatusBadge } from '../../components/UIStates';
import { useAuth } from '../../context/AuthContext';
import api, { getApiError } from '../../api/client';
import { formatCurrency, formatDate } from '../../utils/formatters';

const LIFECYCLE_STEPS = [
  { key: 'REQUESTED', label: 'Requested' },
  { key: 'ACCEPTED', label: 'Accepted' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'COMPLETED', label: 'Completed' },
];

export function CustomerOverviewPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/bookings/dashboard/customer');
      setData(res.data?.data);
    } catch (err) {
      setError(getApiError(err, 'Could not load your dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const firstName = (user?.name || 'there').split(' ')[0];
  const activeBooking = data?.activeBooking;
  const activeStepIdx = activeBooking
    ? LIFECYCLE_STEPS.findIndex((s) => s.key === activeBooking.status)
    : -1;

  return (
    <CustomerLayout title="Overview">
      {/* Header row matching screenshot */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-navy sm:text-[28px]">
            Good to see you, {firstName}
          </h2>
          <p className="mt-1 text-sm text-ink-secondary">Here’s what’s happening at home.</p>
        </div>
        <Link to="/customer/browse" className="btn-primary self-start sm:self-auto px-5 py-2.5">
          Book a service <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {loading ? (
        <LoadingState message="Loading your dashboard..." />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="space-y-6">
          {/* Active booking banner card matching screenshot */}
          {activeBooking ? (
            <div className="overflow-hidden rounded-2xl bg-navy text-white shadow-soft grid md:grid-cols-12">
              <div className="p-6 sm:p-8 flex flex-col justify-between md:col-span-7">
                <div>
                  <StatusBadge
                    status={activeBooking.status}
                    className="bg-white/95 border-transparent"
                  />
                  <h3 className="mt-4 text-2xl font-bold tracking-tight sm:text-[26px]">
                    {activeBooking.service?.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-300">
                    {activeBooking.provider?.name || activeBooking.provider?.businessName},{' '}
                    {formatDate(activeBooking.scheduledDate)} at {activeBooking.startTime}
                  </p>
                </div>
                <div className="mt-6">
                  <Link
                    to={`/customer/bookings/${activeBooking.id}`}
                    className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-navy transition hover:bg-slate-100"
                  >
                    Track booking <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
              <div className="hidden md:block md:col-span-5 bg-navy-light relative min-h-[200px]">
                {activeBooking.service?.imageUrl ? (
                  <img
                    src={activeBooking.service.imageUrl}
                    alt={activeBooking.service.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-slate-400 text-sm">
                    {activeBooking.service?.category?.name || 'Service visit'}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <EmptyState
              icon={CalendarCheck}
              title="No active bookings right now"
              description="Need an electrician, plumber, or cleaner? Browse verified local services and pick a fixed slot."
              action={
                <Link to="/customer/browse" className="btn-primary">
                  Browse services <ArrowRight className="h-4 w-4" />
                </Link>
              }
            />
          )}

          {/* 4-column stat strip matching screenshot */}
          <div className="grid overflow-hidden rounded-2xl border border-surface-border bg-white shadow-card sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-surface-border">
            <div className="bg-navy p-5 sm:p-6 text-white">
              <p className="text-xs font-medium text-slate-300">Upcoming visits</p>
              <p className="mt-2 text-2xl font-extrabold">{data?.stats?.upcomingVisits ?? 0}</p>
            </div>
            <div className="p-5 sm:p-6">
              <p className="text-xs font-medium text-ink-secondary">Completed</p>
              <p className="mt-2 text-2xl font-extrabold text-navy">{data?.stats?.completedVisits ?? 0}</p>
            </div>
            <div className="p-5 sm:p-6">
              <p className="text-xs font-medium text-ink-secondary">Spent on completed visits</p>
              <p className="mt-2 text-2xl font-extrabold text-navy">
                {formatCurrency(data?.stats?.totalSpent ?? 0)}
              </p>
            </div>
            <div className="p-5 sm:p-6">
              <p className="text-xs font-medium text-ink-secondary">Saved professionals</p>
              <p className="mt-2 text-2xl font-extrabold text-navy">
                {data?.stats?.savedProfessionals ?? 0}
              </p>
            </div>
          </div>

          {/* 2-column chart & progress timeline */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="card p-6 lg:col-span-8">
              <h3 className="text-sm font-bold text-navy">Home care spend, last six months</h3>
              <div className="mt-5 h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data?.spendingByMonth || []} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5EAF2" />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `₹${v}`}
                    />
                    <Tooltip
                      cursor={{ fill: '#F1F5F9' }}
                      formatter={(value) => [formatCurrency(value), 'Spent']}
                      contentStyle={{ borderRadius: '12px', border: '1px solid #E5EAF2', fontSize: '12px' }}
                    />
                    <Bar dataKey="amount" fill="#3979F6" radius={[6, 6, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card p-6 lg:col-span-4">
              <h3 className="text-sm font-bold text-navy">Next visit progress</h3>
              {activeBooking ? (
                <div className="mt-5 space-y-5">
                  {LIFECYCLE_STEPS.map((step, idx) => {
                    const done = idx <= activeStepIdx;
                    return (
                      <div key={step.key} className="relative flex items-center gap-3.5">
                        {idx < LIFECYCLE_STEPS.length - 1 && (
                          <span
                            className={`absolute left-[13px] top-7 h-6 w-[2px] ${
                              idx < activeStepIdx ? 'bg-brand' : 'bg-surface-border'
                            }`}
                          />
                        )}
                        <span
                          className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                            done ? 'bg-brand text-white' : 'border border-surface-border bg-surface-bg text-ink-muted'
                          }`}
                        >
                          {done ? <Check className="h-3.5 w-3.5 stroke-[2.5]" /> : <Circle className="h-2.5 w-2.5" />}
                        </span>
                        <span className={`text-sm font-semibold ${done ? 'text-navy' : 'text-ink-muted'}`}>
                          {step.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="mt-4 text-sm text-ink-secondary">
                  Book a service to track live status progress here.
                </p>
              )}
            </div>
          </div>

          {/* Recent booking activity preview */}
          <div className="card p-6">
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-sm font-bold text-navy">Recent booking activity</h3>
              <Link to="/customer/bookings" className="text-xs font-semibold text-brand hover:underline">
                View all bookings →
              </Link>
            </div>
            {data?.recentBookings?.length ? (
              <div className="mt-4 divide-y divide-surface-border">
                {data.recentBookings.map((b) => (
                  <Link
                    key={b.id}
                    to={`/customer/bookings/${b.id}`}
                    className="flex flex-col gap-2 py-3.5 transition hover:bg-surface-bg/70 -mx-2 px-2 rounded-xl sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="text-sm font-semibold text-navy">{b.service?.title}</p>
                      <p className="text-xs text-ink-secondary">
                        {b.provider?.businessName} • {formatDate(b.scheduledDate)} • {b.startTime}–{b.endTime}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold text-navy">{formatCurrency(b.price)}</span>
                      <StatusBadge status={b.status} />
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm text-ink-secondary">No bookings yet.</p>
            )}
          </div>
        </div>
      )}
    </CustomerLayout>
  );
}
