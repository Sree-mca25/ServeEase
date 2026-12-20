import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { CustomerLayout } from './CustomerLayout';
import { LoadingState, EmptyState, ErrorState } from '../../components/UIStates';
import api, { getApiError } from '../../api/client';

export function CustomerReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/reviews/mine')
      .then((res) => setReviews(res.data?.data || []))
      .catch((err) => setError(getApiError(err)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <CustomerLayout title="Reviews">
      <h2 className="text-2xl font-extrabold tracking-tight text-navy">My reviews</h2>
      <p className="mt-1 mb-6 text-sm text-ink-secondary">
        Feedback you have shared for completed bookings.
      </p>
      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} />
      ) : reviews.length === 0 ? (
        <EmptyState
          icon={Star}
          title="No reviews submitted yet"
          description="After a service is marked Completed, open its booking details to leave a rating."
          action={<Link to="/customer/bookings" className="btn-secondary">View bookings</Link>}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {reviews.map((r) => (
            <div key={r.id} className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-bold text-navy">{r.booking?.service?.title}</h3>
                  <p className="text-xs text-ink-secondary">{r.provider?.businessName} • {r.booking?.bookingCode}</p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {r.rating}/5
                </span>
              </div>
              {r.comment && <p className="mt-3 text-sm text-ink-secondary">{r.comment}</p>}
            </div>
          ))}
        </div>
      )}
    </CustomerLayout>
  );
}
