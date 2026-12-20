import { Link } from 'react-router-dom';
import { ShieldCheck, Lock, CheckCircle2, Users } from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';

export function AboutPage() {
  return (
    <PublicLayout>
      <section className="bg-navy py-16 text-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-cyanaccent">About ServeEase</p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Built to make everyday home services reliable, transparent, and conflict-free.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300">
            Finding a trusted electrician or plumber shouldn’t mean endless phone calls and guesswork about arrival times. ServeEase connects households with admin-verified professionals on one unified platform.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-2">
          {[
            {
              icon: ShieldCheck,
              title: 'Verified professionals only',
              desc: 'Every service provider registers as Pending and must be reviewed and approved by an administrator before appearing in public search or receiving bookings.',
            },
            {
              icon: Lock,
              title: 'Double-booking prevention',
              desc: 'Our booking engine uses PostgreSQL transactions, row-level locking, and partial unique indexes so two overlapping requests can never be accepted for the same slot.',
            },
            {
              icon: CheckCircle2,
              title: 'Strict booking lifecycle',
              desc: 'Every visit follows Requested → Accepted → In Progress → Completed (or Rejected/Cancelled). Every change writes a status-history record and sends an in-app notification.',
            },
            {
              icon: Users,
              title: 'Three roles, one platform',
              desc: 'Dedicated dashboards empower Customers to book and review, Service Providers to manage slots and jobs, and Admins to keep the marketplace trustworthy.',
            },
          ].map((card) => (
            <div key={card.title} className="card p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-light text-brand">
                <card.icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-navy">{card.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{card.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 rounded-2xl border border-surface-border bg-white p-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-lg font-bold text-navy">Have a question about ServeEase?</h3>
            <p className="text-sm text-ink-secondary">Reach out directly or browse our frequently asked questions.</p>
          </div>
          <Link to="/contact" className="btn-primary shrink-0">
            Contact our team
          </Link>
        </div>
      </section>
    </PublicLayout>
  );
}
