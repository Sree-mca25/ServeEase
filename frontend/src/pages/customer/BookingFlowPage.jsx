import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Calendar, CheckCircle2, Clock, Loader2, ShieldCheck } from 'lucide-react';
import { CustomerLayout } from './CustomerLayout';
import { LoadingState, ErrorState } from '../../components/UIStates';
import { useToast } from '../../context/ToastContext';
import api, { getApiError } from '../../api/client';
import { formatCurrency, formatDate, formatDuration } from '../../utils/formatters';

export function BookingFlowPage() {
  const { serviceId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [step, setStep] = useState(1); // 1: Service & Date, 2: Time Slot, 3: Address & Review, 4: Done
  const [service, setService] = useState(null);
  const [slots, setSlots] = useState([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdBooking, setCreatedBooking] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError('');
    api
      .get(`/services/${serviceId}`)
      .then(async (res) => {
        const svc = res.data?.data;
        setService(svc);
        const slotRes = await api.get(`/providers/${svc.provider.id}/availability?includeBooked=true`);
        const allSlots = slotRes.data?.data || [];
        setSlots(allSlots);
        const firstAvailable = allSlots.find((s) => !s.isBooked);
        if (firstAvailable) setSelectedDate(firstAvailable.slotDate);
        else if (allSlots[0]) setSelectedDate(allSlots[0].slotDate);
      })
      .catch((err) => setError(getApiError(err, 'Could not load service details.')))
      .finally(() => setLoading(false));
  }, [serviceId]);

  const availableDates = useMemo(
    () => [...new Set(slots.map((s) => s.slotDate))].sort(),
    [slots]
  );

  const slotsForDate = useMemo(
    () => slots.filter((s) => s.slotDate === selectedDate),
    [slots, selectedDate]
  );

  const handleConfirm = async () => {
    if (!address.trim() || address.trim().length < 8) {
      toast.error('Please enter your complete service address (at least 8 characters).');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post('/bookings', {
        serviceId: service.id,
        slotId: selectedSlot.id,
        address: address.trim(),
        notes: notes.trim(),
      });
      setCreatedBooking(res.data?.data);
      setStep(4);
      toast.success('Booking requested! The provider has been notified.');
    } catch (err) {
      toast.error(getApiError(err, 'Could not complete booking. Please choose another slot.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CustomerLayout title="Book a service">
      <Link
        to="/customer/browse"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-navy"
      >
        <ArrowLeft className="h-4 w-4" /> Back to browse services
      </Link>

      {loading ? (
        <LoadingState message="Loading service & available slots..." />
      ) : error ? (
        <ErrorState message={error} />
      ) : step === 4 && createdBooking ? (
        <div className="card mx-auto max-w-xl p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h2 className="mt-4 text-2xl font-bold text-navy">Booking requested!</h2>
          <p className="mt-2 text-sm text-ink-secondary">
            Reference <strong className="text-navy">{createdBooking.bookingCode}</strong> has been sent to{' '}
            <strong>{createdBooking.provider?.businessName}</strong>. We’ll notify you as soon as they accept.
          </p>
          <div className="mt-6 rounded-2xl bg-surface-bg p-4 text-left text-sm space-y-1.5">
            <div className="flex justify-between">
              <span className="text-ink-secondary">Service</span>
              <span className="font-semibold text-navy">{createdBooking.service?.title}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-secondary">Schedule</span>
              <span className="font-semibold text-navy">
                {formatDate(createdBooking.scheduledDate)} • {createdBooking.startTime}–{createdBooking.endTime}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-secondary">Payment method</span>
              <span className="font-semibold text-navy">Pay after service</span>
            </div>
            <div className="flex justify-between border-t border-surface-border pt-2">
              <span className="text-ink-secondary">Total</span>
              <span className="font-bold text-navy">{formatCurrency(createdBooking.price)}</span>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              onClick={() => navigate(`/customer/bookings/${createdBooking.id}`)}
              className="btn-primary"
            >
              Track booking <ArrowRight className="h-4 w-4" />
            </button>
            <Link to="/customer" className="btn-secondary">
              Go to overview
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Main wizard */}
          <div className="card p-6 sm:p-8 lg:col-span-8">
            {/* Step indicator */}
            <div className="mb-8 flex items-center gap-2 text-xs font-semibold">
              {[
                { n: 1, label: 'Date' },
                { n: 2, label: 'Time slot' },
                { n: 3, label: 'Review & confirm' },
              ].map((item, idx) => (
                <div key={item.n} className="flex items-center gap-2 flex-1">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                      step >= item.n ? 'bg-brand text-white' : 'bg-surface-muted text-ink-muted'
                    }`}
                  >
                    {item.n}
                  </span>
                  <span className={step >= item.n ? 'text-navy' : 'text-ink-muted'}>{item.label}</span>
                  {idx < 2 && <span className="h-[1px] flex-1 bg-surface-border" />}
                </div>
              ))}
            </div>

            {step === 1 && (
              <div>
                <h2 className="text-xl font-bold text-navy">Select an available date</h2>
                <p className="mt-1 text-sm text-ink-secondary">
                  Choose a day to view fixed appointment windows for {service.provider?.businessName}.
                </p>

                {availableDates.length === 0 ? (
                  <p className="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
                    This provider has not published upcoming availability slots yet. Please check back later or pick another professional.
                  </p>
                ) : (
                  <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {availableDates.map((d) => {
                      const active = d === selectedDate;
                      const openCount = slots.filter((s) => s.slotDate === d && !s.isBooked).length;
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => {
                            setSelectedDate(d);
                            setSelectedSlot(null);
                          }}
                          className={`rounded-2xl border p-4 text-left transition ${
                            active
                              ? 'border-brand bg-brand-light text-navy'
                              : 'border-surface-border bg-white hover:border-brand/40'
                          }`}
                        >
                          <Calendar className={`h-4 w-4 ${active ? 'text-brand' : 'text-ink-muted'}`} />
                          <p className="mt-2 text-sm font-bold text-navy">
                            {formatDate(d, { weekday: 'short', day: 'numeric', month: 'short' })}
                          </p>
                          <p className="mt-0.5 text-[11px] text-ink-secondary">
                            {openCount} open slot{openCount === 1 ? '' : 's'}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="mt-8 flex justify-end">
                  <button
                    disabled={!selectedDate}
                    onClick={() => setStep(2)}
                    className="btn-primary"
                  >
                    Continue to slots <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div>
                <h2 className="text-xl font-bold text-navy">Pick a fixed time slot</h2>
                <p className="mt-1 text-sm text-ink-secondary">
                  {formatDate(selectedDate, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                </p>

                <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {slotsForDate.map((s) => {
                    const chosen = selectedSlot?.id === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        disabled={s.isBooked}
                        onClick={() => setSelectedSlot(s)}
                        className={`rounded-2xl border px-4 py-4 text-center text-sm font-semibold transition ${
                          s.isBooked
                            ? 'cursor-not-allowed border-surface-border bg-surface-muted text-ink-muted line-through'
                            : chosen
                            ? 'border-navy bg-navy text-white shadow-sm'
                            : 'border-surface-border bg-white text-navy hover:border-brand'
                        }`}
                      >
                        <Clock className="mx-auto mb-1.5 h-4 w-4 opacity-75" />
                        {s.startTime} – {s.endTime}
                        {s.isBooked && <span className="mt-1 block text-[10px] no-underline">Booked</span>}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-8 flex items-center justify-between">
                  <button onClick={() => setStep(1)} className="btn-secondary">
                    <ArrowLeft className="h-4 w-4" /> Back
                  </button>
                  <button disabled={!selectedSlot} onClick={() => setStep(3)} className="btn-primary">
                    Review booking <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-xl font-bold text-navy">Service address & confirmation</h2>
                  <p className="mt-1 text-sm text-ink-secondary">
                    Confirm where the professional should arrive and share any helpful notes.
                  </p>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-navy">Full service address *</label>
                  <textarea
                    rows={3}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="House/Flat no., street, landmark, area, Bengaluru PIN"
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-navy">Booking notes (optional)</label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Describe the issue or parking/gate instructions..."
                    className="input-field"
                  />
                </div>

                <div className="flex items-start gap-2.5 rounded-xl border border-cyan-200 bg-cyanaccent-light/60 p-3.5 text-xs text-cyan-900">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyan-700" />
                  <span>
                    <strong>Pay after service:</strong> No online payment is taken now. Settle {formatCurrency(service.price)} once the job is marked Completed.
                  </span>
                </div>

                <div className="mt-6 flex items-center justify-between pt-2">
                  <button onClick={() => setStep(2)} className="btn-secondary">
                    <ArrowLeft className="h-4 w-4" /> Back
                  </button>
                  <button disabled={submitting} onClick={handleConfirm} className="btn-primary px-6">
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" /> Confirming...
                      </>
                    ) : (
                      <>
                        Request booking • Pay after service
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Summary Sidebar */}
          <aside className="lg:col-span-4">
            <div className="card p-5 sticky top-24">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Booking summary</p>
              {service.imageUrl && (
                <img
                  src={service.imageUrl}
                  alt={service.title}
                  className="mt-3 h-32 w-full rounded-xl object-cover"
                />
              )}
              <h3 className="mt-4 text-base font-bold text-navy">{service.title}</h3>
              <p className="text-xs text-ink-secondary">{service.provider?.businessName}</p>
              <div className="mt-4 space-y-2 border-t border-surface-border pt-4 text-xs">
                <div className="flex justify-between">
                  <span className="text-ink-secondary">Category</span>
                  <span className="font-semibold text-navy">{service.category?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-secondary">Duration</span>
                  <span className="font-semibold text-navy">{formatDuration(service.durationMinutes)}</span>
                </div>
                {selectedDate && (
                  <div className="flex justify-between">
                    <span className="text-ink-secondary">Date</span>
                    <span className="font-semibold text-navy">{formatDate(selectedDate)}</span>
                  </div>
                )}
                {selectedSlot && (
                  <div className="flex justify-between">
                    <span className="text-ink-secondary">Slot</span>
                    <span className="font-semibold text-navy">
                      {selectedSlot.startTime}–{selectedSlot.endTime}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-surface-border pt-3 text-sm">
                  <span className="font-semibold text-ink">Service fee</span>
                  <span className="font-extrabold text-navy">{formatCurrency(service.price)}</span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}
    </CustomerLayout>
  );
}
