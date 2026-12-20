import { useState, useEffect, useCallback } from 'react';
import { Check, Loader2, Plus, Search, X } from 'lucide-react';
import { AdminLayout } from './AdminLayout';
import {
  ApprovalBadge,
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  Pagination,
  StatusBadge,
} from '../../components/UIStates';
import { useToast } from '../../context/ToastContext';
import api, { getApiError } from '../../api/client';
import { formatCurrency, formatDate, ROLE_LABELS } from '../../utils/formatters';

export function AdminUsersPage() {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/users', { params: { page, limit: 12, search, role } });
      setUsers(res.data?.data || []);
      setMeta(res.data?.meta || null);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, [page, search, role]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleActive = async (u) => {
    try {
      await api.patch(`/admin/users/${u.id}`, { isActive: !u.isActive });
      toast.success(`Account ${!u.isActive ? 'activated' : 'deactivated'}.`);
      await load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <AdminLayout title="Users">
      <div className="mb-6">
        <h2 className="text-2xl font-extrabold text-navy">Registered users</h2>
        <p className="mt-1 text-sm text-ink-secondary">Search and manage all platform accounts.</p>
      </div>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search name, email, or phone..." className="input-field pl-10" />
        </div>
        <select value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }} className="input-field sm:w-48">
          <option value="ALL">All roles</option>
          <option value="CUSTOMER">Customers</option>
          <option value="SERVICE_PROVIDER">Providers</option>
          <option value="ADMIN">Admins</option>
        </select>
      </div>
      {loading ? <LoadingState /> : error ? <ErrorState message={error} onRetry={load} /> : (
        <div className="card p-5 overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[640px]">
            <thead className="border-b border-surface-border text-xs text-ink-muted">
              <tr>
                <th className="py-2.5 pr-4">Name</th>
                <th className="py-2.5 pr-4">Email</th>
                <th className="py-2.5 pr-4">Role</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 pr-4 font-semibold text-navy">{u.name}</td>
                  <td className="py-3 pr-4 text-ink-secondary">{u.email}</td>
                  <td className="py-3 pr-4 text-xs font-semibold text-brand">{ROLE_LABELS[u.role] || u.role}</td>
                  <td className="py-3 pr-4">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${u.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="py-3 text-right">
                    {u.role !== 'ADMIN' && (
                      <button onClick={() => toggleActive(u)} className="text-xs font-semibold text-brand hover:underline">
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination meta={meta} onPageChange={setPage} />
        </div>
      )}
    </AdminLayout>
  );
}

export function AdminProvidersPage({ pendingOnly = false }) {
  const toast = useToast();
  const [providers, setProviders] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState(pendingOnly ? 'PENDING' : 'ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/providers', {
        params: { page, limit: 12, search, status: pendingOnly ? 'PENDING' : status },
      });
      setProviders(res.data?.data || []);
      setMeta(res.data?.meta || null);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, [page, search, status, pendingOnly]);

  useEffect(() => {
    load();
  }, [load]);

  const decide = async (id, approvalStatus) => {
    try {
      await api.patch(`/admin/providers/${id}`, { approvalStatus });
      toast.success(`Provider status updated to ${approvalStatus}.`);
      await load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <AdminLayout title={pendingOnly ? 'Provider approvals' : 'Providers'}>
      <div className="mb-6">
        <h2 className="text-2xl font-extrabold text-navy">
          {pendingOnly ? 'Provider approvals queue' : 'All service providers'}
        </h2>
        <p className="mt-1 text-sm text-ink-secondary">
          Only approved providers appear in public search and can accept customer bookings.
        </p>
      </div>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search business, owner, or category..." className="input-field pl-10" />
        </div>
        {!pendingOnly && (
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input-field sm:w-48">
            <option value="ALL">All statuses</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>
        )}
      </div>

      {loading ? <LoadingState /> : error ? <ErrorState message={error} onRetry={load} /> : providers.length === 0 ? (
        <EmptyState title="No providers found" description={pendingOnly ? 'Every provider application has been reviewed!' : 'Try adjusting your filters.'} />
      ) : (
        <div className="space-y-3">
          {providers.map((p) => (
            <div key={p.id} className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold text-navy">{p.businessName}</h3>
                  <ApprovalBadge status={p.approvalStatus} />
                </div>
                <p className="mt-0.5 text-sm text-ink-secondary">
                  {p.user?.name} ({p.user?.email}) • {p.primaryCategory} • {p.experienceYears} yrs exp.
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  Areas: {p.serviceAreas?.join(', ')} • {p.serviceCount} services • {p.bookingCount} bookings
                </p>
              </div>
              <div className="flex gap-2 shrink-0">
                {p.approvalStatus !== 'APPROVED' && (
                  <button
                    onClick={() => decide(p.id, 'APPROVED')}
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <Check className="h-3.5 w-3.5" /> Approve
                  </button>
                )}
                {p.approvalStatus !== 'REJECTED' && (
                  <button
                    onClick={() => decide(p.id, 'REJECTED')}
                    className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                  >
                    <X className="h-3.5 w-3.5" /> Reject
                  </button>
                )}
              </div>
            </div>
          ))}
          <Pagination meta={meta} onPageChange={setPage} />
        </div>
      )}
    </AdminLayout>
  );
}

export function AdminCategoriesPage() {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/categories?includeInactive=true');
      setCategories(res.data?.data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/categories', { name, description });
      toast.success('Category added.');
      setModalOpen(false);
      setName('');
      setDescription('');
      await load();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (c) => {
    try {
      await api.patch(`/categories/${c.id}`, { isActive: !c.isActive });
      await load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <AdminLayout title="Service categories">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-navy">Service categories</h2>
          <p className="mt-1 text-sm text-ink-secondary">Manage database-driven service categories shown across ServeEase.</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="btn-primary text-xs sm:text-sm">
          <Plus className="h-4 w-4" /> Add category
        </button>
      </div>
      {loading ? <LoadingState /> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c) => (
            <div key={c.id} className="card p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-navy">{c.name}</h3>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${c.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                    {c.isActive ? 'Active' : 'Hidden'}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-ink-secondary">{c.description}</p>
                <p className="mt-2 text-xs font-semibold text-brand">{c.serviceCount} active services</p>
              </div>
              <button onClick={() => toggleActive(c)} className="btn-secondary mt-4 py-1.5 text-xs">
                {c.isActive ? 'Hide category' : 'Activate category'}
              </button>
            </div>
          ))}
        </div>
      )}
      <Modal open={modalOpen} title="Add service category" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy">Category name</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} className="input-field" placeholder="e.g. Pest Control" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy">Description</label>
            <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="input-field" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />} Create
            </button>
          </div>
        </form>
      </Modal>
    </AdminLayout>
  );
}

export function AdminServicesPage() {
  const [services, setServices] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get('/services', { params: { page, limit: 15 } })
      .then((res) => {
        setServices(res.data?.data || []);
        setMeta(res.data?.meta || null);
      })
      .finally(() => setLoading(false));
  }, [page]);

  return (
    <AdminLayout title="Services">
      <h2 className="text-2xl font-extrabold text-navy">Published services</h2>
      <p className="mt-1 mb-6 text-sm text-ink-secondary">Active catalog listings from approved professionals.</p>
      {loading ? <LoadingState /> : (
        <div className="card p-5 overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[640px]">
            <thead className="border-b border-surface-border text-xs text-ink-muted">
              <tr>
                <th className="py-2.5 pr-4">Service</th>
                <th className="py-2.5 pr-4">Provider</th>
                <th className="py-2.5 pr-4">Category</th>
                <th className="py-2.5 pr-4">Area</th>
                <th className="py-2.5 text-right">Price</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {services.map((s) => (
                <tr key={s.id}>
                  <td className="py-3 pr-4 font-semibold text-navy">{s.title}</td>
                  <td className="py-3 pr-4 text-ink-secondary">{s.provider?.businessName}</td>
                  <td className="py-3 pr-4 text-brand text-xs font-semibold">{s.category?.name}</td>
                  <td className="py-3 pr-4 text-ink-secondary">{s.serviceArea || '—'}</td>
                  <td className="py-3 text-right font-bold text-navy">{formatCurrency(s.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination meta={meta} onPageChange={setPage} />
        </div>
      )}
    </AdminLayout>
  );
}

export function AdminBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/bookings', { params: { page, limit: 15, search, status } });
      setBookings(res.data?.data || []);
      setMeta(res.data?.meta || null);
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <AdminLayout title="All bookings">
      <h2 className="text-2xl font-extrabold text-navy">All bookings</h2>
      <p className="mt-1 mb-5 text-sm text-ink-secondary">Platform-wide booking activity monitor.</p>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search code, customer, provider, or service..." className="input-field pl-10" />
        </div>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input-field sm:w-48">
          <option value="ALL">All statuses</option>
          <option value="REQUESTED">Requested</option>
          <option value="ACCEPTED">Accepted</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="COMPLETED">Completed</option>
          <option value="REJECTED">Rejected</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>
      {loading ? <LoadingState /> : (
        <div className="card p-5 overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[700px]">
            <thead className="border-b border-surface-border text-xs text-ink-muted">
              <tr>
                <th className="py-2.5 pr-4">Code</th>
                <th className="py-2.5 pr-4">Service</th>
                <th className="py-2.5 pr-4">Customer</th>
                <th className="py-2.5 pr-4">Provider</th>
                <th className="py-2.5 pr-4">Schedule</th>
                <th className="py-2.5 pr-4">Price</th>
                <th className="py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td className="py-3 pr-4 font-mono text-xs text-ink-muted">{b.bookingCode}</td>
                  <td className="py-3 pr-4 font-semibold text-navy">{b.service?.title}</td>
                  <td className="py-3 pr-4 text-ink-secondary">{b.customer?.name}</td>
                  <td className="py-3 pr-4 text-ink-secondary">{b.provider?.businessName}</td>
                  <td className="py-3 pr-4 text-ink-secondary">{formatDate(b.scheduledDate)} {b.startTime}</td>
                  <td className="py-3 pr-4 font-bold text-navy">{formatCurrency(b.price)}</td>
                  <td className="py-3"><StatusBadge status={b.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination meta={meta} onPageChange={setPage} />
        </div>
      )}
    </AdminLayout>
  );
}

export function AdminComplaintsPage() {
  const toast = useToast();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState(null);
  const [nextStatus, setNextStatus] = useState('RESOLVED');
  const [note, setNote] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/complaints?limit=30');
      setComplaints(res.data?.data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleUpdate = async () => {
    try {
      await api.patch(`/complaints/${active.id}`, { status: nextStatus, resolutionNote: note });
      toast.success('Complaint updated.');
      setActive(null);
      setNote('');
      await load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <AdminLayout title="Complaints">
      <h2 className="text-2xl font-extrabold text-navy">Complaints & resolution</h2>
      <p className="mt-1 mb-6 text-sm text-ink-secondary">Review and resolve issues raised by customers or providers.</p>
      {loading ? <LoadingState /> : complaints.length === 0 ? (
        <EmptyState title="No complaints" description="All quiet across the marketplace." />
      ) : (
        <div className="space-y-3">
          {complaints.map((c) => (
            <div key={c.id} className="card p-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-ink-muted">{c.complaintCode}</span>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    c.status === 'RESOLVED' ? 'bg-emerald-50 text-emerald-700' : c.status === 'OPEN' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'
                  }`}>
                    {c.status}
                  </span>
                  {c.booking?.bookingCode && <span className="text-xs text-ink-muted">Booking: {c.booking.bookingCode}</span>}
                </div>
                <h3 className="mt-1.5 font-bold text-navy">{c.subject}</h3>
                <p className="mt-1 text-sm text-ink-secondary">{c.details}</p>
                <p className="mt-1 text-xs text-ink-muted">Raised by {c.raiser?.name} ({c.raiser?.email})</p>
                {c.resolutionNote && (
                  <p className="mt-2 rounded-lg bg-surface-bg px-3 py-2 text-xs text-ink">
                    <strong>Resolution:</strong> {c.resolutionNote}
                  </p>
                )}
              </div>
              <button
                onClick={() => {
                  setActive(c);
                  setNextStatus(c.status === 'OPEN' ? 'IN_REVIEW' : 'RESOLVED');
                  setNote(c.resolutionNote || '');
                }}
                className="btn-secondary shrink-0 px-4 py-2 text-xs"
              >
                Update status
              </button>
            </div>
          ))}
        </div>
      )}
      <Modal open={Boolean(active)} title={`Update complaint ${active?.complaintCode || ''}`} onClose={() => setActive(null)}>
        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy">Status</label>
            <select value={nextStatus} onChange={(e) => setNextStatus(e.target.value)} className="input-field">
              <option value="OPEN">OPEN</option>
              <option value="IN_REVIEW">IN_REVIEW</option>
              <option value="RESOLVED">RESOLVED</option>
              <option value="DISMISSED">DISMISSED</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy">Resolution note</label>
            <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} className="input-field" placeholder="Add notes for the user..." />
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setActive(null)} className="btn-secondary">Cancel</button>
            <button onClick={handleUpdate} className="btn-primary">Save update</button>
          </div>
        </div>
      </Modal>
    </AdminLayout>
  );
}
