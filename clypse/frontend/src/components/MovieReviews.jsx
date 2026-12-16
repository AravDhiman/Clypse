import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { reviewsApi } from '../services/api.js';
import { EMPTY_REVIEW } from '../utils/reviewForm.js';
import ReviewForm from './forms/ReviewForm.jsx';
import LoadingSpinner from './LoadingSpinner.jsx';
import ErrorMessage from './ErrorMessage.jsx';
import EmptyState from './EmptyState.jsx';
import Modal from './Modal.jsx';

function reviewerInitials(author) {
  return String(author || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('') || '?';
}

function ReviewStars({ rating }) {
  const stars = Math.max(1, Math.min(5, Math.round(Number(rating) / 2)));
  return (
    <span className="review-card__stars" role="img" aria-label={`${stars} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, index) => (
        <span key={index} aria-hidden="true">{index < stars ? '★' : '☆'}</span>
      ))}
    </span>
  );
}

export default function MovieReviews({ movieId, onSummaryChange }) {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [reviews, setReviews] = useState([]);
  const [mine, setMine] = useState(null);
  const [summary, setSummary] = useState({ count: 0, average: null });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const loadReviews = useCallback(
    async (targetPage, signal) => {
      setLoading(true);
      setError(null);
      try {
        const res = await reviewsApi.list(
          movieId,
          { page: targetPage, limit: 5 },
          { signal }
        );
        if (signal.aborted) return;
        setReviews(res.reviews || []);
        setMine(res.mine || null);
        setSummary(res.summary || { count: 0, average: null });
        setTotalPages(res.pagination?.totalPages || 1);
        onSummaryChange?.(res.summary || { count: 0, average: null });
      } catch (err) {
        if (!signal.aborted) setError(err);
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    },
    [movieId, onSummaryChange]
  );

  useEffect(() => {
    setPage(1);
    setEditing(false);
  }, [movieId]);

  useEffect(() => {
    const controller = new AbortController();
    loadReviews(page, controller.signal);
    return () => controller.abort();
  }, [loadReviews, page, attempt]);

  const handleCreate = async (values) => {
    await reviewsApi.create(movieId, {
      rating: Number(values.rating),
      body: values.body.trim()
    });
    showToast('Review published');
    setPage(1);
    setAttempt((current) => current + 1);
  };

  const handleUpdate = async (values) => {
    if (!mine) return;
    await reviewsApi.update(mine.id, {
      rating: Number(values.rating),
      body: values.body.trim()
    });
    showToast('Review updated');
    setEditing(false);
    setAttempt((current) => current + 1);
  };

  const handleDelete = async () => {
    if (!mine) return;
    setDeleting(true);
    try {
      await reviewsApi.remove(mine.id);
      showToast('Review deleted');
      setEditing(false);
      setConfirmDeleteOpen(false);
      setPage(1);
      setAttempt((current) => current + 1);
    } catch (err) {
      showToast(err.message || 'Could not delete review.');
    } finally {
      setDeleting(false);
    }
  };

  if (loading && reviews.length === 0) return <LoadingSpinner />;
  if (error && reviews.length === 0) {
    return <ErrorMessage message={error.message} onRetry={() => setAttempt((current) => current + 1)} />;
  }

  return (
    <section className="reviews" aria-label="Community reviews">
      <div className="reviews__summary">
        <div>
          <h3>Community Reviews</h3>
          <p className="reviews__meta">
            {summary.count === 0
              ? 'No reviews yet — be the first to weigh in.'
              : `${summary.count} ${summary.count === 1 ? 'review' : 'reviews'} · Average rating ${summary.average}/10`}
          </p>
        </div>
      </div>
      <p className="reviews__demo-notice" role="note">
        Some reviews are fictional sample content for demonstration and are labelled.
      </p>

      {error && reviews.length > 0 && (
        <ErrorMessage message={error.message} onRetry={() => setAttempt((current) => current + 1)} />
      )}

      <div className="reviews__composer">
        {!isAuthenticated ? (
          <p className="reviews__login-prompt">
            <Link to="/login">Log in</Link> to rate and review this film.
          </p>
        ) : mine && !editing ? (
          <div className="review-card review-card--mine">
            <div className="review-card__top">
              <div>
                <span className="review-card__badge">Your review</span>
                <strong>{mine.author}</strong>
              </div>
              <span className="review-card__rating">{mine.rating} / 10</span>
            </div>
            <p className="review-card__body">{mine.body}</p>
            <div className="review-card__actions">
              <button type="button" className="btn btn--outline btn--sm" onClick={() => setEditing(true)}>
                Edit review
              </button>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => setConfirmDeleteOpen(true)}>
                Delete
              </button>
            </div>
          </div>
        ) : mine && editing ? (
          <div className="panel">
            <h4>Edit your review</h4>
            <ReviewForm
              initialValues={{ rating: String(mine.rating), body: mine.body }}
              submitLabel="Save changes"
              onSubmit={handleUpdate}
              onCancel={() => setEditing(false)}
            />
          </div>
        ) : (
          <div className="panel">
            <h4>Write a review</h4>
            <ReviewForm
              initialValues={EMPTY_REVIEW}
              submitLabel="Publish review"
              onSubmit={handleCreate}
            />
          </div>
        )}
      </div>

      {reviews.length === 0 ? (
        <EmptyState
          icon="★"
          title="No reviews yet"
          message="Share your thoughts above once you've watched the film."
        />
      ) : (
        <>
          <ul className="reviews__list">
            {reviews.map((review) => (
              <li key={review.id} className="review-card">
                <div className="review-card__top">
                  <div className="review-card__author">
                    <span className="review-card__avatar" aria-hidden="true">
                      {reviewerInitials(review.author)}
                    </span>
                    <span className="review-card__author-details">
                      <strong>{review.author}</strong>
                      {Boolean(Number(review.is_demo)) && (
                        <span className="review-card__sample">Sample review</span>
                      )}
                      <span className="review-card__date">
                        {new Date(review.updated_at || review.created_at).toLocaleDateString()}
                      </span>
                    </span>
                  </div>
                  <div className="review-card__rating-group">
                    <ReviewStars rating={review.rating} />
                    <span className="review-card__rating">{review.rating} / 10</span>
                  </div>
                </div>
                <p className="review-card__body">{review.body}</p>
              </li>
            ))}
          </ul>

          {totalPages > 1 && (
            <div className="pagination">
              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1 || loading}
              >
                Previous
              </button>
              <span className="pagination__info">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages || loading}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      <Modal
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        title="Delete your review?"
        footer={
          <>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setConfirmDeleteOpen(false)}>
              Cancel
            </button>
            <button type="button" className="btn btn--primary btn--sm" onClick={handleDelete} disabled={deleting}>
              {deleting ? 'Deleting…' : 'Yes, delete'}
            </button>
          </>
        }
      >
        <p>This will permanently remove your rating and review for this film.</p>
      </Modal>
    </section>
  );
}
