import { useCallback, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import FavoriteButton from '../components/FavoriteButton.jsx';
import WatchlistButton from '../components/WatchlistButton.jsx';
import MovieCarousel from '../components/MovieCarousel.jsx';
import MovieReviews from '../components/MovieReviews.jsx';
import StreamScout from '../components/StreamScout.jsx';
import Tabs from '../components/Tabs.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import Breadcrumbs from '../components/Breadcrumbs.jsx';
import { moviesApi } from '../services/api.js';
import { getBackdropUrl } from '../utils/backdropUrl.js';

export default function MovieDetails() {
  const { id } = useParams();
  const { data, loading, error, refetch } = useFetch(
    (signal) => moviesApi.getById(id, { signal }),
    [id]
  );
  const [reviewCount, setReviewCount] = useState(null);
  usePageTitle(data?.movie?.title);

  const handleSummaryChange = useCallback((summary) => {
    setReviewCount(summary?.count ?? 0);
  }, []);

  const movie = data?.movie;
  const related = data?.related;

  const tabs = useMemo(() => {
    if (!movie) return [];
    const genres = (movie.genre || '').split(',').map((g) => g.trim()).filter(Boolean);
    const castList = (movie.cast || '').split(',').map((c) => c.trim()).filter(Boolean);

    return [
      {
        id: 'overview',
        label: 'Cast & Details',
        content: (
          <div className="details-tab">
            <p className="details-tab__synopsis">{movie.description}</p>
            <div className="details-tab__meta">
              {movie.director && (
                <div>
                  <h4>Director</h4>
                  <p>{movie.director}</p>
                </div>
              )}
              {genres.length > 0 && (
                <div>
                  <h4>Genres</h4>
                  <p>{genres.join(' · ')}</p>
                </div>
              )}
              {castList.length > 0 && (
                <div>
                  <h4>Featured Cast</h4>
                  <ul className="cast-list">
                    {castList.map((actor) => (
                      <li key={actor} className="cast-list__chip">{actor}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )
      },
      {
        id: 'reviews',
        label: reviewCount == null ? 'Reviews' : `Reviews (${reviewCount})`,
        content: <MovieReviews movieId={id} onSummaryChange={handleSummaryChange} />
      },
      {
        id: 'stream-scout',
        label: 'StreamScout',
        content: <StreamScout movieId={movie.id} />
      }
    ];
  }, [movie, id, reviewCount, handleSummaryChange]);

  if (loading) return <LoadingSpinner />;
  if (error) {
    return error.status === 404 ? (
      <ErrorMessage title="Movie not found" message="This title may have been removed from Clypse." />
    ) : (
      <ErrorMessage message={error.message} onRetry={refetch} />
    );
  }

  const genres = (movie.genre || '').split(',').map((g) => g.trim()).filter(Boolean);
  const castList = (movie.cast || '').split(',').map((c) => c.trim()).filter(Boolean);
  const year = movie.release_date ? new Date(movie.release_date).getFullYear() : '—';

  return (
    <div className="page page--details">
      <div className="details-hero">
        <div className="details-hero__backdrop">
          <img src={getBackdropUrl(movie.backdrop_url)} alt="" aria-hidden="true" />
          <div className="details-hero__scrim" />
        </div>

        <div className="details-hero__content">
          <Breadcrumbs
            items={[
              { label: 'Home', to: '/' },
              { label: 'Browse', to: '/browse' },
              { label: movie.title }
            ]}
          />
          <img className="details-hero__poster" src={movie.poster_url} alt={`${movie.title} poster`} />

          <div className="details-hero__info">
            <h1 className="details-hero__title hero__title-context">
              <span className="hero__title-backdrop" aria-hidden="true">{movie.title}</span>
              <span className="hero__title-text">{movie.title}</span>
            </h1>
            <div className="details-hero__facts">
              <span className="hero__rating">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.7 7-6.3-3.9L5.7 21l1.7-7L2 9.2l7.1-.6z"/></svg>
                {Number(movie.rating).toFixed(1)}
              </span>
              <span>{year}</span>
              {movie.runtime ? <span>{movie.runtime} min</span> : null}
              {genres.map((g) => <span key={g}>{g}</span>)}
            </div>

            <p className="details-hero__overview">{movie.description}</p>

            <div className="details-hero__crew">
              {movie.director && (
                <div>
                  <h4>Director</h4>
                  <p>{movie.director}</p>
                </div>
              )}
              {castList.length > 0 && (
                <div>
                  <h4>Cast</h4>
                  <p>{castList.join(', ')}</p>
                </div>
              )}
            </div>

            <div className="details-hero__actions">
              <FavoriteButton movie={movie} size="lg" className="btn btn--icon" />
              <WatchlistButton movie={movie} size="lg" className="btn btn--icon" />
            </div>
          </div>
        </div>
      </div>

      <section className="details-tabs-wrap">
        <Tabs key={id} tabs={tabs} label="Movie sections" initialId="overview" />
      </section>

      <div className="page__sections">
        {related && related.length > 0 && (
          <MovieCarousel title="You might also like" movies={related} />
        )}
      </div>

      <p className="details-back">
        <Link to="/browse">← Back to browsing</Link>
      </p>
    </div>
  );
}
