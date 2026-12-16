import { memo } from 'react';
import { Link } from 'react-router-dom';
import FavoriteButton from './FavoriteButton.jsx';
import WatchlistButton from './WatchlistButton.jsx';

function year(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).getFullYear();
}

function MovieCard({ movie }) {
  const primaryGenre = (movie.genre || '').split(',')[0]?.trim();

  return (
    <Link to={`/movie/${movie.id}`} className="movie-card">
      <div className="movie-card__poster">
        <img src={movie.poster_url} alt={`${movie.title} poster`} loading="lazy" />
        <div className="movie-card__scrim" />
        <div className="movie-card__actions">
          <FavoriteButton movie={movie} size="sm" />
          <WatchlistButton movie={movie} size="sm" />
        </div>
        <div className="movie-card__rating">
          <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.7 7-6.3-3.9L5.7 21l1.7-7L2 9.2l7.1-.6z"/></svg>
          {Number(movie.rating).toFixed(1)}
        </div>
      </div>
      <div className="movie-card__meta">
        <h3 className="movie-card__title">{movie.title}</h3>
        <p className="movie-card__sub">
          {year(movie.release_date)}
          {primaryGenre ? ` · ${primaryGenre}` : ''}
        </p>
      </div>
    </Link>
  );
}

// Browse appends pages without replacing earlier movie objects, so memo
// skips cards whose props did not change when the next page arrives.
export default memo(MovieCard);
