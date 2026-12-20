import { useState, useEffect } from 'react';
import { Loader2, Save, Star } from 'lucide-react';
import { ProviderLayout } from './ProviderLayout';
import { LoadingState, EmptyState, ErrorState } from '../../components/UIStates';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api, { getApiError } from '../../api/client';
import { BENGALURU_AREAS } from '../../utils/formatters';

export function ProviderReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/reviews/mine')
      .then((res) => setReviews(res.data?.data || []))
      .catch((err) => setError(getApiError(err)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <ProviderLayout title="Customer reviews">
      <h2 className="text-2xl font-extrabold tracking-tight text-navy">Customer reviews</h2>
      <p className="mt-1 mb-6 text-sm text-ink-secondary">Verified ratings submitted after completed jobs.</p>
      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} />
      ) : reviews.length === 0 ? (
        <EmptyState icon={Star} title="No reviews yet" description="Complete customer jobs to start collecting ratings and feedback." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {reviews.map((r) => (
            <div key={r.id} className="card p-5">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-navy">{r.customer?.name}</h3>
                  <p className="text-xs text-ink-secondary">{r.booking?.service?.title}</p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {r.rating}/5
                </span>
              </div>
              {r.comment && <p className="mt-3 text-sm text-ink-secondary">{r.comment}</p>}
            </div>
          ))}
        </div>
      )}
    </ProviderLayout>
  );
}

export function ProviderProfileSettingsPage() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const profile = user?.providerProfile;

  const [form, setForm] = useState({
    businessName: profile?.businessName || '',
    primaryCategory: profile?.primaryCategory || 'Electrical',
    experienceYears: profile?.experienceYears ?? 0,
    startingPrice: profile?.startingPrice ?? '',
    serviceAreas: profile?.serviceAreas || ['Indiranagar'],
    bio: profile?.bio || '',
  });
  const [saving, setSaving] = useState(false);

  const toggleArea = (area) => {
    setForm((prev) => ({
      ...prev,
      serviceAreas: prev.serviceAreas.includes(area)
        ? prev.serviceAreas.filter((a) => a !== area)
        : [...prev.serviceAreas, area],
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (form.serviceAreas.length === 0) {
      toast.error('Select at least one service area.');
      return;
    }
    setSaving(true);
    try {
      await api.patch('/providers/profile', {
        businessName: form.businessName,
        primaryCategory: form.primaryCategory,
        experienceYears: Number(form.experienceYears),
        startingPrice: form.startingPrice ? Number(form.startingPrice) : undefined,
        serviceAreas: form.serviceAreas,
        bio: form.bio,
      });
      await refreshUser();
      toast.success('Business profile saved.');
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ProviderLayout title="Profile settings">
      <div className="max-w-2xl">
        <h2 className="text-2xl font-extrabold tracking-tight text-navy">Provider profile</h2>
        <p className="mt-1 text-sm text-ink-secondary">Update your business description, areas, and starting price.</p>

        <form onSubmit={handleSave} className="card mt-6 p-6 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy">Business name</label>
              <input required value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy">Primary category</label>
              <select value={form.primaryCategory} onChange={(e) => setForm({ ...form, primaryCategory: e.target.value })} className="input-field">
                {['Electrical', 'Plumbing', 'Home Cleaning', 'Appliance Repair', 'Painting', 'Garden Care'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy">Experience (years)</label>
              <input type="number" min="0" value={form.experienceYears} onChange={(e) => setForm({ ...form, experienceYears: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy">Starting price (₹)</label>
              <input type="number" min="1" value={form.startingPrice} onChange={(e) => setForm({ ...form, startingPrice: e.target.value })} className="input-field" />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-navy">Working areas</label>
            <div className="flex flex-wrap gap-2">
              {BENGALURU_AREAS.map((area) => {
                const selected = form.serviceAreas.includes(area);
                return (
                  <button
                    key={area}
                    type="button"
                    onClick={() => toggleArea(area)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      selected ? 'bg-navy text-white' : 'border border-surface-border bg-white text-ink-secondary hover:text-navy'
                    }`}
                  >
                    {area}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy">About your business</label>
            <textarea rows={4} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} className="input-field" />
          </div>

          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save profile
          </button>
        </form>
      </div>
    </ProviderLayout>
  );
}
