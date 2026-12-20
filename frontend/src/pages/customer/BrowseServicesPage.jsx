import { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { CustomerLayout } from './CustomerLayout';
import { LoadingState, EmptyState, ErrorState, Pagination } from '../../components/UIStates';
import api, { getApiError } from '../../api/client';
import { formatCurrency, formatDuration, BENGALURU_AREAS } from '../../utils/formatters';

export function BrowseServicesPage() {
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

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 10 };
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
    load();
  }, [load]);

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
    <CustomerLayout title="Browse services">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight text-navy sm:text-[28px]">
          Browse services
        </h2>
        <p className="mt-1 text-sm text-ink-secondary">Pick a service to choose a time.</p>

        {/* Search bar matching screenshot */}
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
              placeholder="Search services"
              className="input-field py-2.5 pl-10"
            />
          </form>
          <select
            value={area}
            onChange={(e) => updateFilter({ area: e.target.value })}
            className="input-field md:w-44"
            aria-label="Filter by service area"
          >
            <option value="all">All areas</option>
            {BENGALURU_AREAS.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
          <select
            value={maxPrice}
            onChange={(e) => updateFilter({ maxPrice: e.target.value })}
            className="input-field md:w-40"
            aria-label="Filter by max price"
          >
            <option value="">Any price</option>
            <option value="500">Up to ₹500</option>
            <option value="1000">Up to ₹1,000</option>
            <option value="1500">Up to ₹1,500</option>
          </select>
        </div>

        {/* Pill category filter bar matching screenshot */}
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            onClick={() => updateFilter({ category: 'all' })}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
              category === 'all'
                ? 'bg-navy text-white'
                : 'text-ink-secondary hover:bg-white hover:text-navy'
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
                  : 'text-ink-secondary hover:bg-white hover:text-navy'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Horizontal service cards matching screenshot */}
        <div className="mt-6 space-y-3">
          {loading ? (
            <LoadingState message="Finding available services..." />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : services.length === 0 ? (
            <EmptyState
              title="No matching services"
              description="Try another keyword, area, or category filter."
              action={
                <button
                  onClick={() => {
                    setDraftSearch('');
                    setSearchParams({});
                  }}
                  className="btn-secondary"
                >
                  Reset filters
                </button>
              }
            />
          ) : (
            <>
              {services.map((svc) => (
                <div
                  key={svc.id}
                  className="card flex flex-col gap-4 p-4 transition hover:border-brand/30 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-surface-muted">
                      {svc.imageUrl ? (
                        <img
                          src={svc.imageUrl}
                          alt={svc.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-ink-muted">
                          {svc.category?.name?.slice(0, 3)}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold text-navy sm:text-base">{svc.title}</h3>
                      <p className="mt-0.5 text-xs text-ink-secondary sm:text-sm">
                        {svc.provider?.user?.name || svc.provider?.businessName}, {formatDuration(svc.durationMinutes)}
                        {svc.serviceArea ? ` • ${svc.serviceArea}` : ''}
                      </p>
                      <span className="mt-1 inline-block text-[11px] font-medium text-brand">
                        {svc.category?.name}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-4 sm:justify-end shrink-0 pl-20 sm:pl-0">
                    <span className="text-base font-bold text-navy">
                      {formatCurrency(svc.price)}
                    </span>
                    <Link
                      to={`/customer/book/${svc.id}`}
                      className="btn-navy px-5 py-2 text-xs sm:text-sm"
                    >
                      Book
                    </Link>
                  </div>
                </div>
              ))}
              <Pagination meta={meta} onPageChange={(p) => updateFilter({ page: p })} />
            </>
          )}
        </div>
      </div>
    </CustomerLayout>
  );
}
