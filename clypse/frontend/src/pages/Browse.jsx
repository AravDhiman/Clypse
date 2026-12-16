import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import GenreFilter from '../components/GenreFilter.jsx';
import DensityToggle from '../components/DensityToggle.jsx';
import MovieGrid from '../components/MovieGrid.jsx';
import SearchBar from '../components/SearchBar.jsx';
import SortSelect from '../components/SortSelect.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { moviesApi } from '../services/api.js';
import { usePageTitle } from '../hooks/usePageTitle.js';

const SORT_OPTIONS = [
  { value: 'popularity', label: 'Most Popular', order: 'desc' },
  { value: 'rating', label: 'Top Rated', order: 'desc' },
  { value: 'newest', label: 'Newest', order: 'desc' },
  { value: 'title', label: 'A–Z', order: 'asc' }
];

const PAGE_SIZE = 20;

export default function Browse() {
  usePageTitle('Browse movies');
  const [searchParams, setSearchParams] = useSearchParams();
  const searchParamsRef = useRef(searchParams);
  searchParamsRef.current = searchParams;
  const selectedGenres = [...new Set([
    ...searchParams.getAll('genre'),
    ...(searchParams.get('genres') || '').split(',')
  ].map((genre) => genre.trim()).filter(Boolean))];
  const activeGenresKey = selectedGenres.join(',');
  const query = (searchParams.get('q') || '').trim();
  const sort = searchParams.get('sort') || 'popularity';
  const sortOrder = searchParams.get('order') || (sort === 'title' ? 'asc' : 'desc');

  const [genres, setGenres] = useState([]);
  const [movies, setMovies] = useState([]);
  const [totalMovies, setTotalMovies] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [moreError, setMoreError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  const sentinelRef = useRef(null);
  const loadingMoreRef = useRef(false);
  const filterRef = useRef({ genres: activeGenresKey, query, sort, sortOrder });
  filterRef.current = { genres: activeGenresKey, query, sort, sortOrder };

  useEffect(() => {
    moviesApi.getGenres().then((res) => setGenres(res.genres)).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    setPage(1);
    setLoading(true);
    setTotalMovies(null);
    setError(null);
    setMoreError(null);
    loadingMoreRef.current = false;

    moviesApi
      .getAll({
        q: query,
        genres: activeGenresKey,
        sort,
        order: sortOrder,
        page: 1,
        limit: PAGE_SIZE
      })
      .then((res) => {
        if (cancelled) return;
        setMovies(res.movies);
        setTotalMovies(res.pagination.total);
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
  }, [activeGenresKey, query, sort, sortOrder, attempt]);

  const loadMore = useCallback(() => {
    if (loadingMoreRef.current || page >= totalPages) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    setMoreError(null);

    const nextPage = page + 1;
    const genresAtCall = activeGenresKey;
    const queryAtCall = query;
    const sortAtCall = sort;
    const orderAtCall = sortOrder;

    moviesApi
      .getAll({
        q: query,
        genres: activeGenresKey,
        sort,
        order: sortOrder,
        page: nextPage,
        limit: PAGE_SIZE
      })
      .then((res) => {
        const current = filterRef.current;
        if (
          genresAtCall !== current.genres
          || queryAtCall !== current.query
          || sortAtCall !== current.sort
          || orderAtCall !== current.sortOrder
        ) return;
        setMovies((prev) => [...prev, ...res.movies]);
        setPage(nextPage);
        setTotalPages(res.pagination.totalPages);
      })
      .catch((err) => setMoreError(err.message || 'Could not load more movies.'))
      .finally(() => {
        loadingMoreRef.current = false;
        setLoadingMore(false);
      });
  }, [page, totalPages, activeGenresKey, query, sort, sortOrder]);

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
    const next = new URLSearchParams(searchParamsRef.current);
    value ? next.set(key, value) : next.delete(key);
    searchParamsRef.current = next;
    setSearchParams(next);
  };

  const updateGenres = (genres) => {
    const next = new URLSearchParams(searchParamsRef.current);
    next.delete('genre');
    next.delete('genres');
    genres.forEach((genre) => next.append('genre', genre));
    searchParamsRef.current = next;
    setSearchParams(next);
  };

  const updateSort = (value) => {
    const option = SORT_OPTIONS.find((item) => item.value === value);
    if (!option) return;
    const next = new URLSearchParams(searchParamsRef.current);
    next.set('sort', option.value);
    next.set('order', option.order);
    searchParamsRef.current = next;
    setSearchParams(next);
  };

  const hasMore = page < totalPages;

  return (
    <div className="page page--browse">
      <div className="page-header">
        <h1>Browse movies</h1>
        <p>Filter by genre, sort by what matters to you, and find something to watch tonight.</p>
      </div>

      <div className="browse-search">
        <SearchBar
          initialValue={query}
          onSearch={(value) => updateParam('q', value)}
          debounceMs={300}
          ariaLabel="Search Browse results"
          placeholder="Search by title, director, or cast…"
        />
      </div>

      <div className="browse-controls">
        <GenreFilter genres={genres} active={selectedGenres} onChange={updateGenres} />
        <DensityToggle />
        <SortSelect value={sort} options={SORT_OPTIONS} onChange={updateSort} />
      </div>

      <p className="browse-count" aria-live="polite">
        {loading || totalMovies === null
          ? 'Updating movie count…'
          : `Explore ${totalMovies} ${totalMovies === 1 ? 'movie' : 'movies'}`}
      </p>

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
