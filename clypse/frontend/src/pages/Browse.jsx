import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import GenreFilter from '../components/GenreFilter.jsx';
import DensityToggle from '../components/DensityToggle.jsx';
import MovieGrid from '../components/MovieGrid.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { moviesApi } from '../services/api.js';
import { usePageTitle } from '../hooks/usePageTitle.js';

const SORT_OPTIONS = [
  { value: 'popularity', label: 'Most popular' },
  { value: 'rating', label: 'Top rated' },
  { value: 'newest', label: 'Newest' },
  { value: 'title', label: 'A–Z' }
];

const PAGE_SIZE = 20;

export default function Browse() {
  usePageTitle('Browse movies');
  const [searchParams, setSearchParams] = useSearchParams();
  const activeGenre = searchParams.get('genre') || '';
  const sort = searchParams.get('sort') || 'popularity';

  const [genres, setGenres] = useState([]);
  const [movies, setMovies] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [moreError, setMoreError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  const sentinelRef = useRef(null);
  const loadingMoreRef = useRef(false);
  const filterRef = useRef({ genre: activeGenre, sort });
  filterRef.current = { genre: activeGenre, sort };

  useEffect(() => {
    moviesApi.getGenres().then((res) => setGenres(res.genres)).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    setPage(1);
    setLoading(true);
    setError(null);
    setMoreError(null);
    loadingMoreRef.current = false;

    moviesApi
      .getAll({ genre: activeGenre, sort, page: 1, limit: PAGE_SIZE })
      .then((res) => {
        if (cancelled) return;
        setMovies(res.movies);
        setTotalPages(res.pagination.totalPages);
      })
      .catch((err) => {
        if (!cancelled) setError(err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeGenre, sort, attempt]);

  const loadMore = useCallback(() => {
    if (loadingMoreRef.current || page >= totalPages) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    setMoreError(null);

    const nextPage = page + 1;
    const genreAtCall = activeGenre;
    const sortAtCall = sort;

    moviesApi
      .getAll({ genre: activeGenre, sort, page: nextPage, limit: PAGE_SIZE })
      .then((res) => {
        const current = filterRef.current;
        if (genreAtCall !== current.genre || sortAtCall !== current.sort) return;
        setMovies((prev) => [...prev, ...res.movies]);
        setPage(nextPage);
        setTotalPages(res.pagination.totalPages);
      })
      .catch((err) => setMoreError(err.message || 'Could not load more movies.'))
      .finally(() => {
        loadingMoreRef.current = false;
        setLoadingMore(false);
      });
  }, [page, totalPages, activeGenre, sort]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || loading || page >= totalPages) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) loadMore();
      },
      { rootMargin: '240px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [loading, page, totalPages, loadMore, movies.length]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    value ? next.set(key, value) : next.delete(key);
    setSearchParams(next);
  };

  const hasMore = page < totalPages;

  return (
    <div className="page page--browse">
      <div className="page-header">
        <h1>Browse movies</h1>
        <p>Filter by genre, sort by what matters to you, and find something to watch tonight.</p>
      </div>

      <div className="browse-controls">
        <GenreFilter genres={genres} active={activeGenre} onChange={(g) => updateParam('genre', g)} />
        <DensityToggle />
        <select className="select" value={sort} onChange={(e) => updateParam('sort', e.target.value)} aria-label="Sort movies">
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>

      {loading && <LoadingSpinner />}
      {!loading && error && (
        <ErrorMessage message={error.message} onRetry={() => setAttempt((n) => n + 1)} />
      )}
      {!loading && !error && movies.length === 0 && (
        <EmptyState title="No movies found" message="Try a different genre or clear your filters." />
      )}
      {!loading && !error && movies.length > 0 && (
        <>
          <MovieGrid movies={movies} />
          {hasMore && <div ref={sentinelRef} className="scroll-sentinel" aria-hidden="true" />}
          {hasMore && (
            <div className="load-more">
              <button className="btn btn--outline" onClick={loadMore} disabled={loadingMore}>
                {loadingMore ? 'Loading…' : 'Load more'}
              </button>
            </div>
          )}
          {moreError && (
            <p className="load-more__error" role="alert">{moreError}</p>
          )}
        </>
      )}
    </div>
  );
}
