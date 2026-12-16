import { useMemo, useState } from 'react';
import MovieGrid from './MovieGrid.jsx';
import LoadingSpinner from './LoadingSpinner.jsx';
import ErrorMessage from './ErrorMessage.jsx';
import EmptyState from './EmptyState.jsx';
import Modal from './Modal.jsx';
import { useToast } from '../context/ToastContext.jsx';

const LIST_SORT_OPTIONS = [
  { value: 'recent', label: 'Recently added' },
  { value: 'rating', label: 'Highest rated' },
  { value: 'title', label: 'Title A–Z' }
];

/**
 * Presentational page for a saved-movie list. Receives async state
 * (status/error) from the Zustand store via its parent and renders the
 * loading -> error -> empty -> content states, plus client-side filter/sort.
 * "Clear all" is destructive, so it goes through a confirmation Modal.
 */
export default function MovieListPage({
  title,
  subtitle,
  movies,
  status,
  error,
  onRetry,
  emptyState,
  onClear,
  clearedMessage
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [filterText, setFilterText] = useState('');
  const [sortBy, setSortBy] = useState('recent');
  const { showToast } = useToast();

  const loading = status === 'idle' || status === 'loading';

  const visibleMovies = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    const filtered = q
      ? movies.filter((m) =>
          [m.title, m.genre, m.director].some((field) =>
            String(field || '').toLowerCase().includes(q)
          )
        )
      : movies;

    if (sortBy === 'rating') {
      return [...filtered].sort((a, b) => Number(b.rating) - Number(a.rating));
    }
    if (sortBy === 'title') {
      return [...filtered].sort((a, b) => a.title.localeCompare(b.title));
    }
    return filtered;
  }, [movies, filterText, sortBy]);

  const handleConfirmClear = async () => {
    setClearing(true);
    try {
      await onClear();
      showToast(clearedMessage);
    } catch (err) {
      showToast(err.message);
    } finally {
      setClearing(false);
      setConfirmOpen(false);
    }
  };

  return (
    <div className="page">
      <div className="page-header page-header--row">
        <div>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
        {!loading && movies.length > 0 && (
          <button type="button" className="btn btn--outline btn--sm" onClick={() => setConfirmOpen(true)}>
            Clear all
          </button>
        )}
      </div>

      {!loading && status === 'succeeded' && movies.length > 0 && (
        <div className="list-controls">
          <input
            type="search"
            className="list-controls__search"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter saved films by title, genre, or director…"
            aria-label="Filter saved films"
          />
          <select
            className="select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort saved films"
          >
            {LIST_SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
      )}

      {loading && <LoadingSpinner />}
      {!loading && status === 'failed' && <ErrorMessage message={error} onRetry={onRetry} />}
      {!loading && status === 'succeeded' && movies.length === 0 && <EmptyState {...emptyState} />}
      {!loading && status === 'succeeded' && movies.length > 0 && visibleMovies.length === 0 && (
        <EmptyState
          icon="⌕"
          title="No matching saved films"
          message={`Nothing in this list matches "${filterText}".`}
          action={
            <button type="button" className="btn btn--outline btn--sm" onClick={() => setFilterText('')}>
              Clear filter
            </button>
          }
        />
      )}
      {!loading && status === 'succeeded' && visibleMovies.length > 0 && (
        <MovieGrid movies={visibleMovies} />
      )}

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title={`Clear your ${title.replace('Your ', '')}?`}
        footer={
          <>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setConfirmOpen(false)}>Cancel</button>
            <button type="button" className="btn btn--primary btn--sm" onClick={handleConfirmClear} disabled={clearing}>
              {clearing ? 'Clearing…' : 'Yes, clear all'}
            </button>
          </>
        }
      >
        <p>This removes all {movies.length} titles from this list. You can add them again any time.</p>
      </Modal>
    </div>
  );
}
