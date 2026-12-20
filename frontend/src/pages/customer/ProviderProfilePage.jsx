import { useState, useEffect, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Bookmark, BookmarkCheck, Clock, MapPin, Star } from 'lucide-react';
import { CustomerLayout } from './CustomerLayout';
import { LoadingState, ErrorState } from '../../components/UIStates';
import { useToast } from '../../context/ToastContext';
import api, { getApiError } from '../../api/client';
import { formatCurrency, formatDuration, getInitials } from '../../utils/formatters';

export function ProviderProfilePage() {
  const { id } = useParams();
  const toast = useToast();
  const [provider, setProvider] = useState(null);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [pRes, sRes] = await Promise.all([
        api.get(`/providers/${id}`),
        api.get(`/providers/${id}/availability`),
      ]);
      setProvider(pRes.data?.data);
      setSlots(sRes.data?.data || []);
    } catch (err) {
      setError(getApiError(err, 'Could not load provider profile.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleSave = async () => {
    try {
      const res = await api.post(`/providers/${id}/save`);
      const saved = res.data?.data?.saved;
      setProvider((prev) => ({ ...prev, isSaved: saved }));
      toast.success(saved ? 'Provider added to saved list.' : 'Removed from saved list.');
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <CustomerLayout title="Provider profile">
      <Link
        to="/customer/providers"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-navy"
      >
        <ArrowLeft className="h-4 w-4" /> Back to providers
      </Link>

      {loading ? (
        <LoadingState message="Loading provider profile..." />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="space-y-6">
          <div className="card p-6 sm:p-8 flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-navy text-xl font-bold text-white">
                {getInitials(provider.businessName)}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-2xl font-extrabold text-navy">{provider.businessName}</h2>
                  <span className="rounded-full bg-cyanaccent-light px-2.5 py-0.5 text-xs font-semibold text-cyan-800">
                    {provider.primaryCategory || 'Verified'}
                  </span>
                </div>
                <p className="mt-0.5 text-sm text-ink-secondary">
                  {provider.name} • {provider.experienceYears} yrs experience • {provider.completedJobs} completed jobs
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-ink-secondary">
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    {provider.rating > 0 ? `${provider.rating.toFixed(1)} (${provider.reviewCount} reviews)` : 'No reviews yet'}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-4 w-4" />
                    {provider.serviceAreas?.join(', ')}
                  </span>
                </div>
                {provider.bio && <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink">{provider.bio}</p>}
              </div>
            </div>
            <button onClick={toggleSave} className="btn-secondary shrink-0 self-start">
              {provider.isSaved ? (
                <>
                  <BookmarkCheck className="h-4 w-4 text-brand" /> Saved
                </>
              ) : (
                <>
                  <Bookmark className="h-4 w-4" /> Save pro
                </>
              )}
            </button>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-8">
              <div>
                <h3 className="text-lg font-bold text-navy">Services offered</h3>
                <div className="mt-3 space-y-3">
                  {provider.services?.map((svc) => (
                    <div key={svc.id} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h4 className="font-bold text-navy">{svc.title}</h4>
                        <p className="text-xs text-ink-secondary">{svc.description}</p>
                        <p className="mt-1 inline-flex items-center gap-1 text-xs text-ink-muted">
                          <Clock className="h-3.5 w-3.5" /> {formatDuration(svc.durationMinutes)}
                        </p>
                      </div>
                      <div className="flex items-center gap-4 shrink-0">
                        <span className="text-base font-bold text-navy">{formatCurrency(svc.price)}</span>
                        <Link to={`/customer/book/${svc.id}`} className="btn-navy px-4 py-2 text-xs">
                          Book
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-lg font-bold text-navy">Customer reviews</h3>
                {provider.reviews?.length ? (
                  <div className="mt-3 space-y-3">
                    {provider.reviews.map((r) => (
                      <div key={r.id} className="card p-4">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-semibold text-navy">{r.customerName}</p>
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {r.rating}/5
                          </span>
                        </div>
                        {r.comment && <p className="mt-1.5 text-sm text-ink-secondary">{r.comment}</p>}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-ink-secondary">No customer reviews yet.</p>
                )}
              </div>
            </div>

            <div className="lg:col-span-4">
              <div className="card p-5">
                <h3 className="text-sm font-bold text-navy">Next available slots</h3>
                {slots.length ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {slots.slice(0, 12).map((s) => (
                      <span
                        key={s.id}
                        className="rounded-lg border border-surface-border bg-surface-bg px-2.5 py-1 text-xs font-medium text-navy"
                      >
                        {s.slotDate.slice(5)} • {s.startTime}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-ink-secondary">No open slots currently published.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </CustomerLayout>
  );
}
