import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, Star } from 'lucide-react';
import { ProviderLayout } from './ProviderLayout';
import { LoadingState, ErrorState, ApprovalBadge, StatusBadge } from '../../components/UIStates';
import api, { getApiError } from '../../api/client';
import { formatCurrency, formatDate } from '../../utils/formatters';

export function ProviderOverviewPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/providers/me/dashboard');
      setData(res.data?.data);
    } catch (err) {
      setError(getApiError(err, 'Could not load provider dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const profile = data?.providerProfile;

  return (
    <ProviderLayout title="Provider overview">
      {loading ? (
        <LoadingState message="Loading your dashboard..." />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-2xl font-extrabold tracking-tight text-navy">
                  {profile?.businessName}
                </h2>
                <ApprovalBadge status={profile?.approvalStatus} />
              </div>
              <p className="mt-1 text-sm text-ink-secondary">
                {profile?.primaryCategory || 'Service professional'} •{' '}
                {profile?.serviceAreas?.join(', ') || 'No service area set'}
              </p>
            </div>
            <Link to="/provider/requests" className="btn-primary self-start sm:self-auto">
              Manage requests <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {profile?.approvalStatus === 'PENDING' && (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <p className="font-semibold">Your profile is pending admin approval.</p>
                <p className="mt-0.5 text-amber-800">
                  While pending, you can set up your services and availability slots, but you will only appear in public search once approved by an administrator.
                </p>
              </div>
            </div>
          )}

          {profile?.approvalStatus === 'REJECTED' && (
            <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <div>
                <p className="font-semibold">Your application needs attention.</p>
                <p className="mt-0.5">{profile.rejectionReason || 'Please update your profile details and contact support.'}</p>
              </div>
            </div>
          )}

          {/* 4-column stat strip matching customer dashboard */}
          <div className="grid overflow-hidden rounded-2xl border border-surface-border bg-white shadow-card sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-surface-border">
            <div className="bg-navy p-5 sm:p-6 text-white">
              <p className="text-xs font-medium text-slate-300">New booking requests</p>
              <p className="mt-2 text-2xl font-extrabold">{data?.stats?.newRequests ?? 0}</p>
            </div>
            <div className="p-5 sm:p-6">
              <p className="text-xs font-medium text-ink-secondary">Accepted bookings</p>
              <p className="mt-2 text-2xl font-extrabold text-navy">{data?.stats?.acceptedBookings ?? 0}</p>
            </div>
            <div className="p-5 sm:p-6">
              <p className="text-xs font-medium text-ink-secondary">Active jobs</p>
              <p className="mt-2 text-2xl font-extrabold text-navy">{data?.stats?.activeJobs ?? 0}</p>
            </div>
            <div className="p-5 sm:p-6">
              <p className="text-xs font-medium text-ink-secondary">Completed jobs</p>
              <div className="mt-2 flex items-baseline justify-between">
                <p className="text-2xl font-extrabold text-navy">{data?.stats?.completedJobs ?? 0}</p>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {data?.stats?.averageRating > 0 ? data.stats.averageRating.toFixed(1) : 'New'}
                </span>
              </div>
            </div>
          </div>

          {/* Upcoming Queue */}
          <div className="card p-6">
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-sm font-bold text-navy">Upcoming requests & active jobs</h3>
              <Link to="/provider/active" className="text-xs font-semibold text-brand hover:underline">
                View active jobs →
              </Link>
            </div>
            {data?.upcomingBookings?.length ? (
              <div className="mt-4 divide-y divide-surface-border">
                {data.upcomingBookings.map((b) => (
                  <div key={b.id} className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm font-semibold text-navy">{b.serviceTitle}</p>
                      <p className="text-xs text-ink-secondary">
                        {b.customerName} • {formatDate(b.scheduledDate)} • {b.startTime}–{b.endTime}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold text-navy">{formatCurrency(b.price)}</span>
                      <StatusBadge status={b.status} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-sm text-ink-secondary">No pending requests or active jobs right now.</p>
            )}
          </div>
        </div>
      )}
    </ProviderLayout>
  );
}
