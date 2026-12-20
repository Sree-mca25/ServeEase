import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, Star, MapPin, Briefcase } from 'lucide-react';
import { CustomerLayout } from './CustomerLayout';
import { LoadingState, EmptyState, ErrorState, Pagination } from '../../components/UIStates';
import api, { getApiError } from '../../api/client';
import { formatCurrency, BENGALURU_AREAS, getInitials } from '../../utils/formatters';

export function SearchProvidersPage() {
  const [categories, setCategories] = useState([]);
  const [providers, setProviders] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [area, setArea] = useState('all');
  const [maxPrice, setMaxPrice] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    api.get('/categories').then((r) => setCategories(r.data?.data || [])).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 9 };
      if (search.trim()) params.search = search.trim();
      if (category !== 'all') params.category = category;
      if (area !== 'all') params.area = area;
      if (maxPrice) params.maxPrice = maxPrice;
      const res = await api.get('/providers', { params });
      setProviders(res.data?.data || []);
      setMeta(res.data?.meta || null);
    } catch (err) {
      setError(getApiError(err, 'Could not load providers.'));
    } finally {
      setLoading(false);
    }
  }, [page, search, category, area, maxPrice]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <CustomerLayout title="Search providers">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight text-navy">Search providers</h2>
        <p className="mt-1 text-sm text-ink-secondary">
          Compare admin-approved professionals by rating, experience, area, and pricing.
        </p>

        <div className="mt-6 grid gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by provider name or specialty..."
              className="input-field pl-10"
            />
          </div>
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="input-field"
          >
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>{c.name}</option>
            ))}
          </select>
          <select
            value={area}
            onChange={(e) => {
              setArea(e.target.value);
              setPage(1);
            }}
            className="input-field"
          >
            <option value="all">All areas</option>
            {BENGALURU_AREAS.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {['', '500', '1000', '1500'].map((val) => (
            <button
              key={val || 'any'}
              onClick={() => {
                setMaxPrice(val);
                setPage(1);
              }}
              className={`rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                maxPrice === val
                  ? 'bg-navy text-white'
                  : 'border border-surface-border bg-white text-ink-secondary hover:text-navy'
              }`}
            >
              {val ? `Under ₹${val}` : 'Any price'}
            </button>
          ))}
        </div>

        <div className="mt-6">
          {loading ? (
            <LoadingState message="Loading approved providers..." />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : providers.length === 0 ? (
            <EmptyState
              title="No approved providers found"
              description="Try widening your area, category, or price filter."
            />
          ) : (
            <>
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {providers.map((p) => (
                  <div key={p.id} className="card flex flex-col p-6">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy text-sm font-bold text-white">
                          {getInitials(p.businessName)}
                        </div>
                        <div className="min-w-0">
                          <h3 className="truncate font-bold text-navy">{p.businessName}</h3>
                          <p className="truncate text-xs text-ink-secondary">{p.name}</p>
                        </div>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-xs font-bold text-amber-700">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {p.rating > 0 ? p.rating.toFixed(1) : 'New'}
                      </span>
                    </div>

                    <p className="mt-3 line-clamp-2 text-sm text-ink-secondary">{p.bio}</p>

                    <div className="mt-4 flex flex-wrap gap-2 text-xs text-ink-secondary">
                      <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2.5 py-0.5">
                        <Briefcase className="h-3 w-3" /> {p.experienceYears} yrs
                      </span>
                      {p.serviceAreas?.slice(0, 2).map((a) => (
                        <span key={a} className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2.5 py-0.5">
                          <MapPin className="h-3 w-3" /> {a}
                        </span>
                      ))}
                    </div>

                    <div className="mt-auto flex items-center justify-between border-t border-surface-border pt-4 mt-5">
                      <div>
                        <p className="text-[11px] text-ink-muted">Starts at</p>
                        <p className="text-base font-bold text-navy">
                          {formatCurrency(p.startingPrice || 0)}
                        </p>
                      </div>
                      <Link to={`/customer/providers/${p.id}`} className="btn-navy px-4 py-2 text-xs">
                        View profile
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
              <Pagination meta={meta} onPageChange={setPage} />
            </>
          )}
        </div>
      </div>
    </CustomerLayout>
  );
}
