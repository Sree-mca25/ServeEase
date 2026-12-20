import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, X } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { AdminLayout } from './AdminLayout';
import { LoadingState, ErrorState, StatusBadge } from '../../components/UIStates';
import { useToast } from '../../context/ToastContext';
import api, { getApiError } from '../../api/client';
import { formatCurrency, formatDate } from '../../utils/formatters';

export function AdminDashboardPage() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/dashboard');
      setData(res.data?.data);
    } catch (err) {
      setError(getApiError(err, 'Could not load admin dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const decideProvider = async (id, approvalStatus) => {
    try {
      await api.patch(`/admin/providers/${id}`, { approvalStatus });
      toast.success(`Provider ${approvalStatus.toLowerCase()}.`);
      await load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const s = data?.stats || {};

  return (
    <AdminLayout title="Admin dashboard">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-navy">Platform overview</h2>
          <p className="mt-1 text-sm text-ink-secondary">
            Monitor approvals, bookings, customers, and open complaints.
          </p>
        </div>
        <Link to="/admin/approvals" className="btn-primary text-xs sm:text-sm">
          Pending approvals ({s.pendingApprovals ?? 0}) <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="space-y-6">
          {/* Stat grid */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl bg-navy p-5 text-white shadow-soft">
              <p className="text-xs font-medium text-slate-300">Pending approvals</p>
              <p className="mt-2 text-3xl font-extrabold">{s.pendingApprovals ?? 0}</p>
            </div>
            <div className="card p-5">
              <p className="text-xs font-medium text-ink-secondary">Total customers</p>
              <p className="mt-2 text-3xl font-extrabold text-navy">{s.totalCustomers ?? 0}</p>
            </div>
            <div className="card p-5">
              <p className="text-xs font-medium text-ink-secondary">Total providers</p>
              <p className="mt-2 text-3xl font-extrabold text-navy">{s.totalProviders ?? 0}</p>
            </div>
            <div className="card p-5">
              <p className="text-xs font-medium text-ink-secondary">Open complaints</p>
              <p className="mt-2 text-3xl font-extrabold text-rose-600">{s.openComplaints ?? 0}</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="card p-5">
              <p className="text-xs font-medium text-ink-secondary">Total bookings</p>
              <p className="mt-1.5 text-2xl font-extrabold text-navy">{s.totalBookings ?? 0}</p>
            </div>
            <div className="card p-5">
              <p className="text-xs font-medium text-ink-secondary">Active bookings</p>
              <p className="mt-1.5 text-2xl font-extrabold text-brand">{s.activeBookings ?? 0}</p>
            </div>
            <div className="card p-5">
              <p className="text-xs font-medium text-ink-secondary">Completed bookings</p>
              <p className="mt-1.5 text-2xl font-extrabold text-emerald-600">{s.completedBookings ?? 0}</p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="card p-6 lg:col-span-6">
              <h3 className="text-sm font-bold text-navy">Bookings by status</h3>
              <div className="mt-4 h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data?.bookingsByStatus || []}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5EAF2" />
                    <XAxis dataKey="status" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E5EAF2', fontSize: '12px' }} />
                    <Bar dataKey="count" fill="#3979F6" radius={[6, 6, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card p-6 lg:col-span-6">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-navy">Quick provider approvals</h3>
                <Link to="/admin/approvals" className="text-xs font-semibold text-brand hover:underline">
                  View all →
                </Link>
              </div>
              {data?.pendingProviders?.length ? (
                <div className="mt-4 divide-y divide-surface-border">
                  {data.pendingProviders.map((p) => (
                    <div key={p.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-sm font-bold text-navy">{p.businessName}</p>
                        <p className="text-xs text-ink-secondary">
                          {p.ownerName} • {p.primaryCategory} • {p.experienceYears} yrs
                        </p>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <button
                          onClick={() => decideProvider(p.id, 'APPROVED')}
                          className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          <Check className="h-3.5 w-3.5" /> Approve
                        </button>
                        <button
                          onClick={() => decideProvider(p.id, 'REJECTED')}
                          className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                        >
                          <X className="h-3.5 w-3.5" /> Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-4 text-sm text-ink-secondary">No pending provider approvals.</p>
              )}
            </div>
          </div>

          <div className="card p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-navy">Recent bookings</h3>
              <Link to="/admin/bookings" className="text-xs font-semibold text-brand hover:underline">
                View all bookings →
              </Link>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-surface-border text-xs text-ink-muted">
                  <tr>
                    <th className="py-2.5 pr-4 font-semibold">Code</th>
                    <th className="py-2.5 pr-4 font-semibold">Service</th>
                    <th className="py-2.5 pr-4 font-semibold">Customer</th>
                    <th className="py-2.5 pr-4 font-semibold">Provider</th>
                    <th className="py-2.5 pr-4 font-semibold">Date</th>
                    <th className="py-2.5 pr-4 font-semibold">Price</th>
                    <th className="py-2.5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {data?.recentBookings?.map((b) => (
                    <tr key={b.id}>
                      <td className="py-3 pr-4 font-mono text-xs text-ink-muted">{b.bookingCode}</td>
                      <td className="py-3 pr-4 font-semibold text-navy">{b.serviceTitle}</td>
                      <td className="py-3 pr-4 text-ink-secondary">{b.customerName}</td>
                      <td className="py-3 pr-4 text-ink-secondary">{b.providerName}</td>
                      <td className="py-3 pr-4 text-ink-secondary">{formatDate(b.scheduledDate)}</td>
                      <td className="py-3 pr-4 font-semibold text-navy">{formatCurrency(b.price)}</td>
                      <td className="py-3"><StatusBadge status={b.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
