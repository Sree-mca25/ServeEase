import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, ExternalLink } from 'lucide-react';
import api, { getApiError } from '../api/client';
import { LoadingState, EmptyState, ErrorState } from './UIStates';
import { formatRelativeTime } from '../utils/formatters';
import { useToast } from '../context/ToastContext';

export function NotificationsView() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/notifications');
      setItems(res.data?.data?.items || []);
      setUnreadCount(res.data?.data?.unreadCount || 0);
    } catch (err) {
      setError(getApiError(err, 'Could not load notifications.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast.success('All notifications marked as read.');
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-navy">Notifications</h2>
          <p className="text-sm text-ink-secondary">
            {unreadCount > 0 ? `${unreadCount} unread update${unreadCount > 1 ? 's' : ''}` : 'You are all caught up.'}
          </p>
        </div>
        {unreadCount > 0 && (
          <button onClick={markAllRead} className="btn-secondary text-xs">
            <CheckCheck className="h-4 w-4" /> Mark all as read
          </button>
        )}
      </div>

      {loading ? (
        <LoadingState message="Loading notifications..." />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="Booking updates, approvals, and review alerts will appear here."
        />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div
              key={n.id}
              className={`card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between ${
                !n.isRead ? 'border-brand/30 bg-brand-light/25' : ''
              }`}
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <span
                  className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                    !n.isRead ? 'bg-brand' : 'bg-slate-200'
                  }`}
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-navy">{n.title}</h3>
                    <span className="text-xs text-ink-muted">{formatRelativeTime(n.createdAt)}</span>
                  </div>
                  <p className="mt-0.5 text-sm text-ink-secondary">{n.message}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {n.link && (
                  <Link
                    to={n.link}
                    onClick={() => !n.isRead && markRead(n.id)}
                    className="btn-secondary px-3.5 py-1.5 text-xs"
                  >
                    Open <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                )}
                {!n.isRead && (
                  <button onClick={() => markRead(n.id)} className="text-xs font-semibold text-brand hover:underline px-2">
                    Mark read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
