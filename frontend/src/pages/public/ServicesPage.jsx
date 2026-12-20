import { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Star, MapPin, Clock } from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { LoadingState, EmptyState, ErrorState, Pagination } from '../../components/UIStates';
import api, { getApiError } from '../../api/client';
import { formatCurrency, formatDuration, BENGALURU_AREAS } from '../../utils/formatters';
import { useAuth } from '../../context/AuthContext';

export function ServicesPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || 'all';
  const area = searchParams.get('area') || 'all';
  const maxPrice = searchParams.get('maxPrice') || '';
  const page = Number(searchParams.get('page') || 1);

  const [draftSearch, setDraftSearch] = useState(search);

  useEffect(() => {
    api.get('/categories').then((r) => setCategories(r.data?.data || [])).catch(() => {});
  }, []);

  const fetchServices = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 9 };
      if (search) params.search = search;
      if (category && category !== 'all') params.category = category;
      if (area && area !== 'all') params.area = area;
      if (maxPrice) params.maxPrice = maxPrice;
      const res = await api.get('/services', { params });
      setServices(res.data?.data || []);
      setMeta(res.data?.meta || null);
    } catch (err) {
      setError(getApiError(err, 'Could not load services.'));
    } finally {
      setLoading(false);
    }
  }, [page, search, category, area, maxPrice]);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  const updateFilter = (updates) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([k, v]) => {
      if (!v || v === 'all') next.delete(k);
      else next.set(k, String(v));
    });
    if (!('page' in updates)) next.set('page', '1');
    setSearchParams(next);
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-extrabold tracking-tight text-navy">Browse services</h1>
          <p className="mt-1.5 text-sm text-ink-secondary">
            Explore transparent pricing from approved local professionals. Sign in as a customer to book a fixed slot.
          </p>
        </div>

        {/* Search & Filters */}
        <div className="mt-6 flex flex-col gap-3 md:flex-row">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateFilter({ search: draftSearch.trim() });
            }}
            className="relative flex-1"
          >
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="text"
              value={draftSearch}
              onChange={(e) => setDraftSearch(e.target.value)}
              placeholder="Search services or providers..."
              className="input-field pl-10"
            />
          </form>
          <select
            value={area}
            onChange={(e) => updateFilter({ area: e.target.value })}
            className="input-field md:w-48"
            aria-label="Filter by area"
          >
            <option value="all">All areas</option>
            {BENGALURU_AREAS.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
          <select
            value={maxPrice}
            onChange={(e) => updateFilter({ maxPrice: e.target.value })}
            className="input-field md:w-44"
            aria-label="Filter by max price"
          >
            <option value="">Any price</option>
            <option value="500">Under ₹500</option>
            <option value="1000">Under ₹1,000</option>
            <option value="1500">Under ₹1,500</option>
          </select>
        </div>

        {/* Category Pills */}
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            onClick={() => updateFilter({ category: 'all' })}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
              category === 'all'
                ? 'bg-navy text-white'
                : 'bg-white border border-surface-border text-ink-secondary hover:text-navy'
            }`}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => updateFilter({ category: cat.slug })}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                category === cat.slug
                  ? 'bg-navy text-white'
                  : 'bg-white border border-surface-border text-ink-secondary hover:text-navy'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Results */}
        <div className="mt-8">
          {loading ? (
            <LoadingState message="Loading available services..." />
          ) : error ? (
            <ErrorState message={error} onRetry={fetchServices} />
          ) : services.length === 0 ? (
            <EmptyState
              title="No services matched your filters"
              description="Try clearing your search term or switching to another service category."
              action={
                <button
                  onClick={() => {
                    setDraftSearch('');
                    setSearchParams({});
                  }}
                  className="btn-secondary"
                >
                  Clear filters
                </button>
              }
            />
          ) : (
            <>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {services.map((svc) => (
                  <div key={svc.id} className="card overflow-hidden flex flex-col">
                    <div className="h-44 w-full overflow-hidden bg-surface-muted">
                      {svc.imageUrl ? (
                        <img src={svc.imageUrl} alt={svc.title} className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full items-center justify-center text-sm text-ink-muted">
                          {svc.category?.name}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-brand">{svc.category?.name}</span>
                        {svc.provider?.rating > 0 && (
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            {svc.provider.rating.toFixed(1)}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1.5 text-base font-bold text-navy">{svc.title}</h3>
                      <p className="mt-1 text-xs text-ink-secondary">{svc.provider?.businessName}</p>
                      <div className="mt-3 flex flex-wrap gap-3 text-xs text-ink-secondary">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" /> {formatDuration(svc.durationMinutes)}
                        </span>
                        {svc.serviceArea && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" /> {svc.serviceArea}
                          </span>
                        )}
                      </div>
                      <div className="mt-auto flex items-center justify-between border-t border-surface-border pt-4 mt-5">
                        <span className="text-lg font-bold text-navy">{formatCurrency(svc.price)}</span>
                        <Link
                          to={user?.role === 'CUSTOMER' ? `/customer/book/${svc.id}` : '/login'}
                          className="btn-navy px-4 py-2 text-xs"
                        >
                          Book
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <Pagination meta={meta} onPageChange={(p) => updateFilter({ page: p })} />
            </>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
