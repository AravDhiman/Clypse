import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../context/ToastContext.jsx';
import { reviewsApi } from '../services/api.js';
import { formatReviewDate } from '../utils/formatReviewDate.js';
import ReviewForm from './forms/ReviewForm.jsx';
import LoadingSpinner from './LoadingSpinner.jsx';
import ErrorMessage from './ErrorMessage.jsx';
import Modal from './Modal.jsx';

const REVIEW_SORT_OPTIONS = [
  { value: 'recent', label: 'Recently updated' },
  { value: 'highest', label: 'Highest rating' },
  { value: 'lowest', label: 'Lowest rating' },
  { value: 'title', label: 'Movie A–Z' }
];

/**
 * Displays every review posted by the logged-in user and lets them edit or
 * delete any review in place without navigating to each movie page.
 */
export default function UserReviewsManager({
  title = 'Reviews posted',
  subtitle = 'All reviews you have posted across Clypse. Edit or delete any review right here.',
  onSummaryChange
}) {
  const { showToast } = useToast();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterText, setFilterText] = useState('');
  const [sortBy, setSortBy] = useState('recent');
  const [editingId, setEditingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadMine = useCallback(async (signal) => {
    setLoading(true);
    setError(null);
    try {
      const res = await reviewsApi.listMine({ signal });
      const list = res?.reviews || [];
      setReviews(list);
      onSummaryChange?.(res?.summary || { count: list.length, average: null });
    } catch (err) {
      if (err?.name !== 'AbortError') setError(err);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [onSummaryChange]);

  useEffect(() => {
    const controller = new AbortController();
    loadMine(controller.signal);
    return () => controller.abort();
  }, [loadMine]);

  const summary = useMemo(() => {
    const count = reviews.length;
    const average = count
      ? Number((reviews.reduce((sum, r) => sum + Number(r.rating), 0) / count).toFixed(1))
      : null;
    return { count, average };
  }, [reviews]);

  const visibleReviews = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    const filtered = q
      ? reviews.filter((r) =>
          [r.movie_title, r.body, r.genre].some((field) =>
            String(field || '').toLowerCase().includes(q)
          )
        )
      : reviews;

    if (sortBy === 'highest') {
      return [...filtered].sort((a, b) => Number(b.rating) - Number(a.rating));
    }
    if (sortBy === 'lowest') {
      return [...filtered].sort((a, b) => Number(a.rating) - Number(b.rating));
    }
    if (sortBy === 'title') {
      return [...filtered].sort((a, b) => (a.movie_title || '').localeCompare(b.movie_title || ''));
    }
    return filtered;
  }, [reviews, filterText, sortBy]);

  const handleUpdate = async (reviewId, values) => {
    const rating = Number(values.rating);
    const body = values.body.trim();
    await reviewsApi.update(reviewId, { rating, body });

    const next = reviews.map((r) =>
      r.id === reviewId ? { ...r, rating, body, updated_at: new Date().toISOString() } : r
    );
    setReviews(next);
    const count = next.length;
    const average = count
      ? Number((next.reduce((sum, r) => sum + Number(r.rating), 0) / count).toFixed(1))
      : null;
    onSummaryChange?.({ count, average });

    setEditingId(null);
    showToast('Review updated ✓');
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await reviewsApi.remove(deleteTarget.id);
      const next = reviews.filter((r) => r.id !== deleteTarget.id);
      setReviews(next);
      const count = next.length;
      const average = count
        ? Number((next.reduce((sum, r) => sum + Number(r.rating), 0) / count).toFixed(1))
        : null;
      onSummaryChange?.({ count, average });
      if (editingId === deleteTarget.id) setEditingId(null);
      setDeleteTarget(null);
      showToast('Review deleted');
    } catch (err) {
      showToast(err.message || 'Could not delete review.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="panel reviews-manager" aria-label={title}>
      <div className="reviews-manager__header">
        <div>
          <h2>{title}</h2>
          <p className="reviews-manager__subtitle">{subtitle}</p>
        </div>
        {!loading && !error && summary.count > 0 && (
          <p className="reviews-manager__stats">
            {summary.count} {summary.count === 1 ? 'review' : 'reviews'} · Avg {summary.average}/10
          </p>
        )}
      </div>

      {loading && <LoadingSpinner />}
      {!loading && error && (
        <ErrorMessage message={error.message} onRetry={() => loadMine()} />
      )}

      {!loading && !error && reviews.length === 0 && (
        <p className="panel__empty">
          You haven&apos;t posted any reviews yet.{' '}
          <Link to="/browse">Browse movies</Link> to rate and review a film.
        </p>
      )}

      {!loading && !error && reviews.length > 0 && (
        <>
          <div className="reviews-manager__controls">
            <input
              type="search"
              className="reviews-manager__search"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Filter your reviews by movie title or text…"
              aria-label="Filter your posted reviews"
            />
            <select
              className="select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort your posted reviews"
            >
              {REVIEW_SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

          {visibleReviews.length === 0 ? (
            <p className="panel__empty">
              No posted reviews match &ldquo;{filterText}&rdquo;.{' '}
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => setFilterText('')}>
                Clear filter
              </button>
            </p>
          ) : (
            <ul className="reviews-manager__list">
              {visibleReviews.map((review) => {
                const isEditing = editingId === review.id;
                const year = review.release_date ? new Date(review.release_date).getFullYear() : null;
                const primaryGenre = (review.genre || '').split(',')[0]?.trim();

                return (
                  <li key={review.id} className="review-card review-card--managed">
                    <div className="review-card__movie">
                      {review.poster_url && (
                        <Link to={`/movie/${review.movie_id}`} className="review-card__poster-link">
                          <img
                            src={review.poster_url}
                            alt={`${review.movie_title} poster`}
                            className="review-card__poster"
                            loading="lazy"
                          />
                        </Link>
                      )}
                      <div className="review-card__movie-meta">
                        <div className="review-card__top">
                          <div>
                            <Link to={`/movie/${review.movie_id}`} className="review-card__movie-title">
                              {review.movie_title}
                            </Link>
                            <span className="review-card__date">
                              {[year, primaryGenre].filter(Boolean).join(' · ')}
                            </span>
                          </div>
                          <span className="review-card__rating">{review.rating} / 10</span>
                        </div>

                        {isEditing ? (
                          <ReviewForm
                            initialValues={{ rating: String(review.rating), body: review.body }}
                            submitLabel="Save changes"
                            onSubmit={(values) => handleUpdate(review.id, values)}
                            onCancel={() => setEditingId(null)}
                          />
                        ) : (
                          <>
                            <p className="review-card__body">{review.body}</p>
                            <div className="review-card__footer">
                              <span className="review-card__updated">
                                Updated {formatReviewDate(review.updated_at || review.created_at)}
                              </span>
                              <div className="review-card__actions">
                                <button
                                  type="button"
                                  className="btn btn--outline btn--sm"
                                  onClick={() => setEditingId(review.id)}
                                >
                                  Edit review
                                </button>
                                <button
                                  type="button"
                                  className="btn btn--ghost btn--sm"
                                  onClick={() => setDeleteTarget(review)}
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={`Delete review for ${deleteTarget?.movie_title || 'this movie'}?`}
        footer={
          <>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setDeleteTarget(null)}>
              Cancel
            </button>
            <button type="button" className="btn btn--primary btn--sm" onClick={handleConfirmDelete} disabled={deleting}>
              {deleting ? 'Deleting…' : 'Yes, delete'}
            </button>
          </>
        }
      >
        <p>This permanently removes your rating and review for this film.</p>
      </Modal>
    </section>
  );
}
