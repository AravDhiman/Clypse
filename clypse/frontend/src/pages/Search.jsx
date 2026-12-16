import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import SearchBar from '../components/SearchBar.jsx';
import MovieGrid from '../components/MovieGrid.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { moviesApi } from '../services/api.js';
import { usePageTitle } from '../hooks/usePageTitle.js';

export default function Search() {
  usePageTitle('Search');
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') || '';

  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searched, setSearched] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setMovies([]);
      setSearched(false);
      setError(null);
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setSearched(true);

    moviesApi
      .search(trimmed)
      .then((res) => {
        if (!cancelled) setMovies(res.movies);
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
  }, [query, attempt]);

  const handleSearch = (value) => {
    if (value) setSearchParams({ q: value });
    else setSearchParams({});
  };

  return (
    <div className="page page--search">
      <div className="page-header">
        <h1>Search Clypse</h1>
        <p>Find movies by title, director, or cast. Results update as you type.</p>
      </div>

      <div className="search-page__bar">
        <SearchBar initialValue={query} onSearch={handleSearch} debounceMs={400} autoFocus />
      </div>

      {loading && <LoadingSpinner />}
      {!loading && error && (
        <ErrorMessage message={error.message} onRetry={() => setAttempt((n) => n + 1)} />
      )}

      {!loading && !error && searched && (
        <p className="search-page__count">
          {movies.length} {movies.length === 1 ? 'result' : 'results'} for “{query}”
        </p>
      )}

      {!loading && !error && searched && movies.length === 0 && (
        <EmptyState
          title="No movies found"
          message={`We couldn't find anything matching "${query}". Try a different title, actor, or director.`}
        />
      )}

      {!loading && !error && !searched && (
        <EmptyState icon="⌕" title="Start typing to search" message="Search across every title in the Clypse catalog." />
      )}

      {!loading && !error && movies.length > 0 && <MovieGrid movies={movies} />}
    </div>
  );
}
