import { useState, useEffect, useCallback } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Bell, ExternalLink, LogOut, Menu, PanelLeft, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';
import { getInitials, ROLE_LABELS } from '../utils/formatters';

export function DashboardLayout({ title, navItems, notificationRoute, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchUnread = useCallback(async () => {
    try {
      const res = await api.get('/notifications?unreadOnly=true');
      setUnreadCount(res.data?.data?.unreadCount || 0);
    } catch {
      // silently ignore transient poll failures
    }
  }, []);

  useEffect(() => {
    fetchUnread();
    const timer = setInterval(fetchUnread, 30000);
    return () => clearInterval(timer);
  }, [fetchUnread]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const sidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-navy text-slate-300">
      <div className="flex h-16 items-center justify-between px-5">
        <Link to="/" onClick={() => isMobile && setMobileOpen(false)}>
          {collapsed && !isMobile ? (
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-xs font-bold text-white">
              SE
            </span>
          ) : (
            <BrandLogo dark />
          )}
        </Link>
        {isMobile && (
          <button
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="mt-2 flex-1 space-y-1 overflow-y-auto px-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => isMobile && setMobileOpen(false)}
              title={collapsed && !isMobile ? item.label : undefined}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-brand text-white shadow-sm'
                    : 'text-slate-300/90 hover:bg-white/5 hover:text-white'
                } ${collapsed && !isMobile ? 'justify-center px-2' : ''}`
              }
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
              {(!collapsed || isMobile) && item.badge > 0 && (
                <span className="ml-auto rounded-full bg-cyanaccent/20 px-2 py-0.5 text-[11px] font-semibold text-cyanaccent">
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3 space-y-1">
        <Link
          to="/"
          className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-400 transition hover:bg-white/5 hover:text-white ${
            collapsed && !isMobile ? 'justify-center px-2' : ''
          }`}
        >
          <ExternalLink className="h-[18px] w-[18px] shrink-0" />
          {(!collapsed || isMobile) && <span>Public site</span>}
        </Link>
        <button
          onClick={handleLogout}
          className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-300 ${
            collapsed && !isMobile ? 'justify-center px-2' : ''
          }`}
        >
          <LogOut className="h-[18px] w-[18px] shrink-0" />
          {(!collapsed || isMobile) && <span>Log out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-surface-bg">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 transition-all duration-200 lg:block sticky top-0 h-screen ${
          collapsed ? 'w-[72px]' : 'w-60'
        }`}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-navy/50 backdrop-blur-[1px]" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 h-full w-64 shadow-soft">{sidebarContent(true)}</aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-surface-border bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-1.5 text-ink-secondary hover:bg-surface-muted hover:text-navy lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              onClick={() => setCollapsed((c) => !c)}
              className="hidden rounded-lg p-1.5 text-ink-secondary hover:bg-surface-muted hover:text-navy lg:inline-flex"
              aria-label="Toggle sidebar width"
            >
              <PanelLeft className="h-4 w-4" />
            </button>
            <h1 className="truncate text-sm font-semibold text-navy sm:text-base">{title}</h1>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            {notificationRoute && (
              <Link
                to={notificationRoute}
                className="relative rounded-xl p-2 text-ink-secondary transition hover:bg-surface-muted hover:text-navy"
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-navy px-1 text-[10px] font-bold text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </Link>
            )}

            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy text-xs font-bold text-white">
                {getInitials(user?.name)}
              </div>
              <div className="hidden sm:block leading-tight">
                <p className="text-xs font-semibold text-navy">{user?.name}</p>
                <p className="text-[11px] text-ink-secondary">{ROLE_LABELS[user?.role] || user?.role}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
