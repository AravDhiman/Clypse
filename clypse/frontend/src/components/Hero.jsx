import { Link } from 'react-router-dom';
import FavoriteButton from './FavoriteButton.jsx';
import WatchlistButton from './WatchlistButton.jsx';
import { getBackdropUrl } from '../utils/backdropUrl.js';

export default function Hero({ movie }) {
  if (!movie) return null;
  const genres = (movie.genre || '').split(',').map((g) => g.trim()).filter(Boolean);
  const year = movie.release_date ? new Date(movie.release_date).getFullYear() : '';
  const backdropUrl = getBackdropUrl(movie.backdrop_url);

  return (
    <section className="hero">
      <div className="hero__backdrop">
        <img src={backdropUrl} alt="" aria-hidden="true" />
        <div className="hero__scrim" />
      </div>
      <div className="hero__content">
        <span className="hero__eyebrow">Featured</span>
        <h1 className="hero__title hero__title-context">
          <span className="hero__title-backdrop" aria-hidden="true">{movie.title}</span>
          <span className="hero__title-text">{movie.title}</span>
        </h1>
        <div className="hero__facts">
          <span className="hero__rating">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.7 7-6.3-3.9L5.7 21l1.7-7L2 9.2l7.1-.6z"/></svg>
            {Number(movie.rating).toFixed(1)}
          </span>
          {year && <span>{year}</span>}
          {movie.runtime ? <span>{movie.runtime} min</span> : null}
          {genres.slice(0, 3).map((g) => <span key={g}>{g}</span>)}
        </div>
        <p className="hero__desc">{movie.description}</p>
        <div className="hero__actions">
          <Link to={`/movie/${movie.id}`} className="btn btn--primary">
            View details
          </Link>
          <FavoriteButton movie={movie} size="lg" className="btn btn--icon" />
          <WatchlistButton movie={movie} size="lg" className="btn btn--icon" />
        </div>
      </div>
    </section>
  );
}
