import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useAuth } from '../context/AuthContext';
import { ROLE_HOME } from '../utils/formatters';

const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/services', label: 'Services' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

export function PublicNavbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-surface-border bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="shrink-0">
          <BrandLogo />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-7 md:flex">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `relative py-1 text-sm font-medium transition ${
                  isActive ? 'text-navy font-semibold' : 'text-ink-secondary hover:text-navy'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {item.label}
                  {isActive && (
                    <span className="absolute -bottom-1 left-0 right-0 h-[2px] rounded-full bg-cyanaccent" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <Link to={ROLE_HOME[user.role] || '/'} className="btn-navy px-5 py-2 text-xs sm:text-sm">
                Dashboard
              </Link>
              <button onClick={handleLogout} className="text-sm font-medium text-ink-secondary hover:text-navy">
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="px-3 py-2 text-sm font-semibold text-navy hover:text-brand">
                Log in
              </Link>
              <Link to="/register" className="btn-navy px-5 py-2 text-sm">
                Create account
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          onClick={() => setOpen((o) => !o)}
          className="rounded-lg p-2 text-navy hover:bg-surface-muted md:hidden"
          aria-label="Toggle navigation menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="border-t border-surface-border bg-white px-4 pb-5 pt-3 md:hidden">
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `rounded-xl px-3 py-2.5 text-sm font-medium ${
                    isActive ? 'bg-brand-light text-brand font-semibold' : 'text-ink-secondary hover:bg-surface-muted'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>
          <div className="mt-4 flex flex-col gap-2 border-t border-surface-border pt-4">
            {user ? (
              <>
                <Link
                  to={ROLE_HOME[user.role] || '/'}
                  onClick={() => setOpen(false)}
                  className="btn-navy w-full"
                >
                  Go to Dashboard
                </Link>
                <button
                  onClick={() => {
                    setOpen(false);
                    handleLogout();
                  }}
                  className="btn-secondary w-full"
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setOpen(false)} className="btn-secondary w-full">
                  Log in
                </Link>
                <Link to="/register" onClick={() => setOpen(false)} className="btn-navy w-full">
                  Create account
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="bg-navy text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="md:col-span-2">
          <BrandLogo dark />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">
            Book verified local electricians, plumbers, cleaners, and repair specialists with fixed appointment slots and pay-after-service peace of mind.
          </p>
        </div>
        <div>
          <h4 className="text-sm font-semibold text-white">Platform</h4>
          <ul className="mt-3 space-y-2 text-sm text-slate-400">
            <li><Link to="/" className="hover:text-white">Home</Link></li>
            <li><Link to="/services" className="hover:text-white">Browse Services</Link></li>
            <li><Link to="/about" className="hover:text-white">About ServeEase</Link></li>
            <li><Link to="/contact" className="hover:text-white">Contact & FAQ</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-semibold text-white">Accounts</h4>
          <ul className="mt-3 space-y-2 text-sm text-slate-400">
            <li><Link to="/login" className="hover:text-white">Sign in</Link></li>
            <li><Link to="/register" className="hover:text-white">Create Customer Account</Link></li>
            <li><Link to="/register?role=SERVICE_PROVIDER" className="hover:text-white">Join as a Professional</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <span>© {new Date().getFullYear()} ServeEase. Built for local homes and trusted pros.</span>
          <span>Indiranagar, Bengaluru • hello@serveease.example</span>
        </div>
      </div>
    </footer>
  );
}

export function PublicLayout({ children, hideFooter = false }) {
  return (
    <div className="flex min-h-screen flex-col bg-surface-bg">
      <PublicNavbar />
      <main className="flex-1">{children}</main>
      {!hideFooter && <PublicFooter />}
    </div>
  );
}
