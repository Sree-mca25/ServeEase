import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Droplets,
  Paintbrush,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Trees,
  Wrench,
  Zap,
} from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import api from '../../api/client';
import { formatCurrency } from '../../utils/formatters';

const ICON_MAP = {
  Zap,
  Droplets,
  Sparkles,
  Wrench,
  Paintbrush,
  Trees,
};

export function HomePage() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [categories, setCategories] = useState([]);
  const [providers, setProviders] = useState([]);
  const [reviews, setReviews] = useState([]);

  useEffect(() => {
    Promise.allSettled([
      api.get('/categories'),
      api.get('/providers?limit=3'),
      api.get('/reviews/featured'),
    ]).then(([catRes, provRes, revRes]) => {
      if (catRes.status === 'fulfilled') setCategories(catRes.value.data?.data || []);
      if (provRes.status === 'fulfilled') setProviders(provRes.value.data?.data || []);
      if (revRes.status === 'fulfilled') setReviews(revRes.value.data?.data || []);
    });
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const qs = searchTerm.trim() ? `?search=${encodeURIComponent(searchTerm.trim())}` : '';
    navigate(`/services${qs}`);
  };

  return (
    <PublicLayout>
      {/* Hero */}
      <section className="relative overflow-hidden bg-navy text-white">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-brand/20 blur-3xl" />
        <div className="absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-cyanaccent/15 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24 lg:px-8">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1 text-xs font-medium text-cyanaccent">
              <ShieldCheck className="h-3.5 w-3.5" />
              Verified local professionals • Pay after service
            </span>
            <h1 className="mt-6 text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
              Home help, booked without the guesswork.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Find trusted electricians, plumbers, cleaners, and appliance pros nearby. Pick a fixed time slot, track every status update, and pay only once the job is done.
            </p>

            <form
              onSubmit={handleSearch}
              className="mt-8 flex flex-col gap-2 rounded-2xl bg-white p-2 shadow-soft sm:flex-row sm:items-center sm:rounded-full max-w-xl"
            >
              <div className="flex flex-1 items-center gap-2.5 px-3 py-2">
                <Search className="h-5 w-5 shrink-0 text-ink-muted" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Try wiring check, leak repair, deep clean..."
                  className="w-full bg-transparent text-sm text-ink placeholder-ink-muted focus:outline-none"
                />
              </div>
              <button type="submit" className="btn-primary shrink-0 px-6 py-3">
                Search services
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-8 flex flex-wrap items-center gap-6 text-xs text-slate-300">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-cyanaccent" /> Fixed appointment slots
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-cyanaccent" /> Admin-approved pros
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-cyanaccent" /> Zero double-booking conflicts
              </span>
            </div>
          </div>

          <div className="hidden lg:col-span-5 lg:block">
            <div className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>Live booking flow</span>
                <span className="rounded-full bg-cyanaccent/20 px-2.5 py-0.5 font-semibold text-cyanaccent">
                  V1 Scope
                </span>
              </div>
              <div className="mt-5 space-y-3">
                {[
                  { title: 'Home wiring safety check', pro: 'Ravi Electricals • 4.9★', price: '₹499', status: 'In Progress' },
                  { title: 'Tap & pipe leak repair', pro: 'FixIt Plumbing • 4.8★', price: '₹349', status: 'Accepted' },
                  { title: 'Garden restoration visit', pro: 'GreenLeaf Gardens • 5.0★', price: '₹999', status: 'Requested' },
                ].map((item) => (
                  <div key={item.title} className="flex items-center justify-between rounded-2xl bg-white p-4 text-ink shadow-sm">
                    <div>
                      <p className="text-sm font-semibold text-navy">{item.title}</p>
                      <p className="text-xs text-ink-secondary">{item.pro}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-navy">{item.price}</p>
                      <span className="text-[11px] font-medium text-brand">{item.status}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-xs text-slate-300">
                <span>Need a trusted pro today?</span>
                <Link to="/register" className="font-semibold text-cyanaccent hover:underline">
                  Create free account →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand">Service categories</p>
            <h2 className="mt-1 text-2xl font-bold text-navy sm:text-3xl">What can we help with today?</h2>
          </div>
          <Link to="/services" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
            View all services <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => {
            const Icon = ICON_MAP[cat.icon] || Wrench;
            return (
              <Link
                key={cat.id}
                to={`/services?category=${encodeURIComponent(cat.slug)}`}
                className="card group flex items-start gap-4 p-5 transition hover:-translate-y-0.5 hover:border-brand/40"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-light text-brand transition group-hover:bg-brand group-hover:text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-navy">{cat.name}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-ink-secondary line-clamp-2">{cat.description}</p>
                  <p className="mt-2 text-xs font-semibold text-brand">{cat.serviceCount} active services →</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* How it works */}
      <section className="border-y border-surface-border bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand">How ServeEase works</p>
            <h2 className="mt-1 text-2xl font-bold text-navy sm:text-3xl">From discovery to review in four clear steps</h2>
          </div>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { step: '01', icon: Search, title: 'Discover', desc: 'Filter approved providers by service category, neighborhood, and upfront price.' },
              { step: '02', icon: CalendarCheck, title: 'Pick a fixed slot', desc: 'Choose an open two-hour window and submit your booking request in seconds.' },
              { step: '03', icon: Clock, title: 'Track lifecycle', desc: 'Watch every transition from Requested → Accepted → In Progress → Completed.' },
              { step: '04', icon: Star, title: 'Pay & review', desc: 'Pay after the work is completed and leave a verified rating for the pro.' },
            ].map((item) => (
              <div key={item.step} className="rounded-2xl border border-surface-border bg-surface-bg p-6">
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy text-cyanaccent">
                    <item.icon className="h-5 w-5" />
                  </span>
                  <span className="text-xs font-bold text-ink-muted">{item.step}</span>
                </div>
                <h3 className="mt-5 font-semibold text-navy">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Providers */}
      {providers.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-brand">Featured professionals</p>
              <h2 className="mt-1 text-2xl font-bold text-navy sm:text-3xl">Top-rated verified pros</h2>
            </div>
            <Link to="/services" className="text-sm font-semibold text-brand hover:underline">
              Explore all services →
            </Link>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {providers.map((p) => (
              <div key={p.id} className="card flex flex-col p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="rounded-full bg-cyanaccent-light px-2.5 py-0.5 text-xs font-semibold text-cyan-800">
                      {p.primaryCategory || 'Verified Pro'}
                    </span>
                    <h3 className="mt-2.5 text-lg font-bold text-navy">{p.businessName}</h3>
                    <p className="text-xs text-ink-secondary">{p.name} • {p.experienceYears} yrs exp.</p>
                  </div>
                  <div className="flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-xs font-bold text-amber-700">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {p.rating > 0 ? p.rating.toFixed(1) : 'New'}
                  </div>
                </div>
                <p className="mt-3 line-clamp-2 text-sm text-ink-secondary">{p.bio}</p>
                <div className="mt-auto flex items-center justify-between border-t border-surface-border pt-4 mt-5">
                  <div>
                    <p className="text-[11px] text-ink-muted">Starts from</p>
                    <p className="text-base font-bold text-navy">{formatCurrency(p.startingPrice || 349)}</p>
                  </div>
                  <Link to={`/login`} className="btn-navy px-4 py-2 text-xs">
                    Book visit
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Customer Reviews */}
      {reviews.length > 0 && (
        <section className="bg-surface-muted/70 py-16 border-t border-surface-border">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-brand">Customer reviews</p>
              <h2 className="mt-1 text-2xl font-bold text-navy sm:text-3xl">Trusted by local households</h2>
            </div>
            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {reviews.slice(0, 3).map((r) => (
                <div key={r.id} className="card p-6">
                  <div className="flex items-center gap-1 text-amber-400">
                    {Array.from({ length: r.rating }).map((_, idx) => (
                      <Star key={idx} className="h-4 w-4 fill-amber-400" />
                    ))}
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-ink">“{r.comment}”</p>
                  <div className="mt-5 border-t border-surface-border pt-4">
                    <p className="text-sm font-semibold text-navy">{r.customer?.name}</p>
                    <p className="text-xs text-ink-secondary">
                      {r.booking?.service?.title} • {r.provider?.businessName}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA Banner */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-navy px-8 py-12 text-white md:flex-row md:items-center lg:px-12">
          <div>
            <h2 className="text-2xl font-bold sm:text-3xl">Ready to book your next visit?</h2>
            <p className="mt-2 max-w-lg text-sm text-slate-300">
              Create a customer account to book verified local pros, or register your business to receive job requests on ServeEase.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/register" className="btn-primary px-6 py-3">
              Create account <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/register?role=SERVICE_PROVIDER" className="btn-secondary border-white/20 bg-white/10 text-white hover:bg-white/20 px-6 py-3">
              Join as a pro
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
