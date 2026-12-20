import { useState, useEffect, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  Loader2,
  MapPin,
  Star,
} from 'lucide-react';
import { CustomerLayout } from './CustomerLayout';
import { LoadingState, ErrorState, StatusBadge, Modal } from '../../components/UIStates';
import { useToast } from '../../context/ToastContext';
import api, { getApiError } from '../../api/client';
import { formatCurrency, formatDate, STATUS_META } from '../../utils/formatters';

export function BookingDetailsPage() {
  const { id } = useParams();
  const toast = useToast();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Cancel modal
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  // Review state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Complaint modal
  const [complaintOpen, setComplaintOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [submittingComplaint, setSubmittingComplaint] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/bookings/${id}`);
      setBooking(res.data?.data);
    } catch (err) {
      setError(getApiError(err, 'Could not load booking details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCancel = async () => {
    setCancelling(true);
    try {
      const res = await api.patch(`/bookings/${id}/cancel`, { reason: cancelReason });
      setBooking(res.data?.data);
      setCancelOpen(false);
      toast.success('Booking cancelled.');
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setCancelling(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      await api.post(`/bookings/${id}/review`, { rating, comment });
      toast.success('Thank you! Your review has been posted.');
      await load();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleComplaintSubmit = async (e) => {
    e.preventDefault();
    setSubmittingComplaint(true);
    try {
      await api.post('/complaints', { bookingId: id, subject, details });
      setComplaintOpen(false);
      setSubject('');
      setDetails('');
      toast.success('Complaint submitted to our admin team.');
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSubmittingComplaint(false);
    }
  };

  const canCancel = booking && ['REQUESTED', 'ACCEPTED'].includes(booking.status);
  const canReview = booking && booking.status === 'COMPLETED' && !booking.review;

  return (
    <CustomerLayout title="Booking details">
      <Link
        to="/customer/bookings"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-navy"
      >
        <ArrowLeft className="h-4 w-4" /> Back to my bookings
      </Link>

      {loading ? (
        <LoadingState message="Loading booking..." />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            {/* Header card */}
            <div className="card p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-xs font-mono text-ink-muted">{booking.bookingCode}</span>
                    <StatusBadge status={booking.status} />
                  </div>
                  <h2 className="mt-2 text-2xl font-extrabold text-navy">{booking.service?.title}</h2>
                  <p className="mt-1 text-sm text-ink-secondary">
                    {booking.provider?.businessName} ({booking.provider?.name})
                  </p>
                </div>
                <p className="text-2xl font-extrabold text-navy">{formatCurrency(booking.price)}</p>
              </div>

              <div className="mt-6 grid gap-3 border-t border-surface-border pt-5 text-sm sm:grid-cols-2">
                <div className="flex items-start gap-2.5">
                  <Calendar className="mt-0.5 h-4 w-4 text-brand shrink-0" />
                  <div>
                    <p className="text-xs text-ink-muted">Date</p>
                    <p className="font-semibold text-navy">{formatDate(booking.scheduledDate)}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 h-4 w-4 text-brand shrink-0" />
                  <div>
                    <p className="text-xs text-ink-muted">Time window</p>
                    <p className="font-semibold text-navy">{booking.startTime} – {booking.endTime}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 sm:col-span-2">
                  <MapPin className="mt-0.5 h-4 w-4 text-brand shrink-0" />
                  <div>
                    <p className="text-xs text-ink-muted">Service address</p>
                    <p className="font-medium text-navy">{booking.address}</p>
                  </div>
                </div>
              </div>

              {booking.notes && (
                <div className="mt-4 rounded-xl bg-surface-bg p-3.5 text-sm text-ink-secondary">
                  <strong className="text-navy">Notes:</strong> {booking.notes}
                </div>
              )}

              {(booking.cancellationReason || booking.rejectionReason) && (
                <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
                  <strong>Reason:</strong> {booking.cancellationReason || booking.rejectionReason}
                </div>
              )}

              <div className="mt-6 flex flex-wrap gap-3">
                {canCancel && (
                  <button onClick={() => setCancelOpen(true)} className="btn-danger text-xs sm:text-sm">
                    Cancel booking
                  </button>
                )}
                <button onClick={() => setComplaintOpen(true)} className="btn-secondary text-xs sm:text-sm">
                  <AlertTriangle className="h-4 w-4" /> Raise complaint
                </button>
              </div>
            </div>

            {/* Review submission or saved review */}
            {canReview && (
              <form onSubmit={handleReviewSubmit} className="card p-6 space-y-4">
                <h3 className="text-lg font-bold text-navy">Rate your experience</h3>
                <p className="text-sm text-ink-secondary">
                  One review is allowed per completed booking. Your feedback helps other homeowners.
                </p>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} stars`}
                      className="rounded-lg p-1 transition hover:scale-110"
                    >
                      <Star
                        className={`h-7 w-7 ${
                          star <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-sm font-semibold text-navy">{rating}/5</span>
                </div>
                <textarea
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share how the visit went..."
                  className="input-field"
                />
                <button type="submit" disabled={submittingReview} className="btn-primary">
                  {submittingReview && <Loader2 className="h-4 w-4 animate-spin" />}
                  Submit review
                </button>
              </form>
            )}

            {booking.review && (
              <div className="card p-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-navy">Your review</h3>
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {booking.review.rating}/5
                  </span>
                </div>
                {booking.review.comment && (
                  <p className="mt-2 text-sm text-ink-secondary">{booking.review.comment}</p>
                )}
              </div>
            )}
          </div>

          {/* Vertical progress timeline */}
          <aside className="lg:col-span-4">
            <div className="card p-6 sticky top-24">
              <h3 className="text-sm font-bold text-navy">Status history</h3>
              <div className="mt-5 space-y-5">
                {booking.statusHistory?.map((h, idx) => (
                  <div key={h.id} className="relative flex items-start gap-3">
                    {idx < booking.statusHistory.length - 1 && (
                      <span className="absolute left-[11px] top-6 h-full w-[2px] bg-surface-border" />
                    )}
                    <span className="relative z-10 mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand text-white">
                      <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-navy">
                        {STATUS_META[h.toStatus]?.label || h.toStatus}
                      </p>
                      {h.note && <p className="text-xs text-ink-secondary">{h.note}</p>}
                      <p className="mt-0.5 text-[11px] text-ink-muted">
                        {new Date(h.createdAt).toLocaleString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                        {h.changedBy?.name ? ` • ${h.changedBy.name}` : ''}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-6 border-t border-surface-border pt-4 text-xs text-ink-secondary">
                Payment method: <strong className="text-navy">Pay after service</strong>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Cancel modal */}
      <Modal open={cancelOpen} title="Cancel this booking?" onClose={() => setCancelOpen(false)}>
        <p className="text-sm text-ink-secondary">
          You can cancel before work begins. If this slot was already accepted, it will become open again.
        </p>
        <textarea
          rows={3}
          value={cancelReason}
          onChange={(e) => setCancelReason(e.target.value)}
          placeholder="Optional reason for cancellation..."
          className="input-field mt-4"
        />
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={() => setCancelOpen(false)} className="btn-secondary">
            Keep booking
          </button>
          <button onClick={handleCancel} disabled={cancelling} className="btn-danger">
            {cancelling && <Loader2 className="h-4 w-4 animate-spin" />}
            Confirm cancellation
          </button>
        </div>
      </Modal>

      {/* Complaint modal */}
      <Modal open={complaintOpen} title="Raise a complaint" onClose={() => setComplaintOpen(false)}>
        <form onSubmit={handleComplaintSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy">Subject</label>
            <input
              type="text"
              required
              minLength={4}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Late arrival or billing question"
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy">Details</label>
            <textarea
              rows={4}
              required
              minLength={10}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Describe what happened so our team can help..."
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setComplaintOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submittingComplaint} className="btn-primary">
              {submittingComplaint && <Loader2 className="h-4 w-4 animate-spin" />}
              Submit complaint
            </button>
          </div>
        </form>
      </Modal>
    </CustomerLayout>
  );
}
