import { useState, useEffect, useCallback } from 'react';
import { CalendarClock, Loader2, Plus, Trash2 } from 'lucide-react';
import { ProviderLayout } from './ProviderLayout';
import { LoadingState, ErrorState } from '../../components/UIStates';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api, { getApiError } from '../../api/client';
import { formatDate } from '../../utils/formatters';

const PRESET_WINDOWS = [
  ['09:00', '11:00'],
  ['11:00', '13:00'],
  ['13:00', '15:00'],
  ['15:00', '17:00'],
  ['17:00', '19:00'],
];

export function ProviderAvailabilityPage() {
  const { user } = useAuth();
  const toast = useToast();
  const providerId = user?.providerProfile?.id;

  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const todayStr = new Date().toISOString().slice(0, 10);
  const [slotDate, setSlotDate] = useState(todayStr);
  const [selectedWindows, setSelectedWindows] = useState(PRESET_WINDOWS.map((w) => w.join('-')));
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!providerId) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/providers/${providerId}/availability?includeBooked=true`);
      setSlots(res.data?.data || []);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, [providerId]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleWindow = (key) => {
    setSelectedWindows((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handlePublish = async () => {
    if (selectedWindows.length === 0) {
      toast.error('Select at least one time window.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        slotDate,
        slots: selectedWindows.map((key) => {
          const [startTime, endTime] = key.split('-');
          return { startTime, endTime };
        }),
      };
      await api.post('/providers/availability', payload);
      toast.success(`Published slots for ${formatDate(slotDate)}.`);
      await load();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (slotId) => {
    try {
      await api.delete(`/providers/availability/${slotId}`);
      toast.success('Slot removed.');
      await load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <ProviderLayout title="Availability">
      <div className="mb-6">
        <h2 className="text-2xl font-extrabold tracking-tight text-navy">Manage availability slots</h2>
        <p className="mt-1 text-sm text-ink-secondary">
          Publish fixed two-hour appointment windows. Accepted slots are locked automatically.
        </p>
      </div>

      <div className="card p-6 mb-6 space-y-4">
        <h3 className="text-sm font-bold text-navy">Publish slots for a date</h3>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy">Date</label>
            <input type="date" min={todayStr} value={slotDate} onChange={(e) => setSlotDate(e.target.value)} className="input-field" />
          </div>
          <div className="flex flex-wrap gap-2 flex-1">
            {PRESET_WINDOWS.map(([s, e]) => {
              const key = `${s}-${e}`;
              const active = selectedWindows.includes(key);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleWindow(key)}
                  className={`rounded-full px-3.5 py-2 text-xs font-semibold transition ${
                    active ? 'bg-navy text-white' : 'border border-surface-border bg-white text-ink-secondary hover:text-navy'
                  }`}
                >
                  {s}–{e}
                </button>
              );
            })}
          </div>
          <button onClick={handlePublish} disabled={saving} className="btn-primary shrink-0">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Save slots
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="card p-6">
          <h3 className="text-sm font-bold text-navy flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-brand" /> Upcoming published slots ({slots.length})
          </h3>
          {slots.length === 0 ? (
            <p className="mt-4 text-sm text-ink-secondary">No upcoming slots published yet.</p>
          ) : (
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {slots.map((s) => (
                <div
                  key={s.id}
                  className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs ${
                    s.isBooked
                      ? 'border-amber-200 bg-amber-50/70 text-amber-900'
                      : 'border-surface-border bg-surface-bg text-navy'
                  }`}
                >
                  <div>
                    <p className="font-semibold">{formatDate(s.slotDate)}</p>
                    <p className="text-ink-secondary">{s.startTime} – {s.endTime}</p>
                  </div>
                  {s.isBooked ? (
                    <span className="rounded-full bg-amber-200/60 px-2 py-0.5 text-[10px] font-bold">Booked</span>
                  ) : (
                    <button
                      onClick={() => handleDelete(s.id)}
                      className="rounded-lg p-1.5 text-ink-muted hover:bg-rose-50 hover:text-rose-600"
                      aria-label="Remove slot"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </ProviderLayout>
  );
}
