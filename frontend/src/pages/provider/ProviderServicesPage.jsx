import { useState, useEffect, useCallback } from 'react';
import { Loader2, Pencil, Plus, Trash2, Wrench } from 'lucide-react';
import { ProviderLayout } from './ProviderLayout';
import { LoadingState, EmptyState, ErrorState, Modal } from '../../components/UIStates';
import { useToast } from '../../context/ToastContext';
import api, { getApiError } from '../../api/client';
import { formatCurrency, formatDuration, BENGALURU_AREAS } from '../../utils/formatters';

const EMPTY_FORM = {
  categoryId: '',
  title: '',
  description: '',
  price: '',
  durationMinutes: 60,
  serviceArea: 'Indiranagar',
  imageUrl: '',
  isActive: true,
};

export function ProviderServicesPage() {
  const toast = useToast();
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [sRes, cRes] = await Promise.all([api.get('/services/mine?limit=50'), api.get('/categories')]);
      setServices(sRes.data?.data || []);
      const cats = cRes.data?.data || [];
      setCategories(cats);
      if (cats.length > 0 && !EMPTY_FORM.categoryId) EMPTY_FORM.categoryId = cats[0].id;
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, categoryId: categories[0]?.id || '' });
    setModalOpen(true);
  };

  const openEdit = (svc) => {
    setEditing(svc);
    setForm({
      categoryId: svc.category?.id || '',
      title: svc.title,
      description: svc.description || '',
      price: String(svc.price),
      durationMinutes: svc.durationMinutes,
      serviceArea: svc.serviceArea || 'Indiranagar',
      imageUrl: svc.imageUrl || '',
      isActive: svc.isActive,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        durationMinutes: Number(form.durationMinutes),
      };
      if (editing) {
        await api.patch(`/services/${editing.id}`, payload);
        toast.success('Service updated.');
      } else {
        await api.post('/services', payload);
        toast.success('Service published.');
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/services/${id}`);
      toast.success('Service removed.');
      await load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <ProviderLayout title="My services">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-navy">My services</h2>
          <p className="mt-1 text-sm text-ink-secondary">Publish offerings, update pricing, and manage durations.</p>
        </div>
        <button onClick={openCreate} className="btn-primary text-xs sm:text-sm">
          <Plus className="h-4 w-4" /> Add service
        </button>
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : services.length === 0 ? (
        <EmptyState
          icon={Wrench}
          title="No services published yet"
          description="Add your first service listing so customers can discover and book you."
          action={<button onClick={openCreate} className="btn-primary"><Plus className="h-4 w-4" /> Add service</button>}
        />
      ) : (
        <div className="space-y-3">
          {services.map((svc) => (
            <div key={svc.id} className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold text-navy">{svc.title}</h3>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${svc.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                    {svc.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  {svc.category?.name} • {formatDuration(svc.durationMinutes)} • {svc.serviceArea}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="text-base font-bold text-navy">{formatCurrency(svc.price)}</span>
                <button onClick={() => openEdit(svc)} className="btn-secondary px-3 py-1.5 text-xs" aria-label="Edit service">
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </button>
                <button onClick={() => handleDelete(svc.id)} className="rounded-full p-2 text-rose-600 hover:bg-rose-50" aria-label="Delete service">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} title={editing ? 'Edit service' : 'Add new service'} onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy">Service title</label>
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-field" placeholder="e.g. Ceiling fan installation" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy">Category</label>
              <select required value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className="input-field">
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy">Service area</label>
              <select value={form.serviceArea} onChange={(e) => setForm({ ...form, serviceArea: e.target.value })} className="input-field">
                {BENGALURU_AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy">Price (₹)</label>
              <input required type="number" min="1" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy">Duration (minutes)</label>
              <input required type="number" min="15" step="15" value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} className="input-field" />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy">Description</label>
            <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy">Image URL (optional)</label>
            <input type="url" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} className="input-field" placeholder="https://..." />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editing ? 'Save changes' : 'Publish service'}
            </button>
          </div>
        </form>
      </Modal>
    </ProviderLayout>
  );
}
