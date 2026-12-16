import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useListsStore } from '../../store/useListsStore.js';
import MovieCarousel from '../../components/MovieCarousel.jsx';
import UserReviewsManager from '../../components/UserReviewsManager.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import { usePageTitle } from '../../hooks/usePageTitle.js';

function topGenres(movies, limit = 5) {
  const counts = {};
  movies.forEach((m) =>
    (m.genre || '').split(',').forEach((g) => {
      const key = g.trim();
      if (key) counts[key] = (counts[key] || 0) + 1;
    })
  );
  return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, limit);
}

function formatMinutes(total) {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return hours ? `${hours}h ${minutes}m` : `${minutes}m`;
}

export default function Dashboard() {
  usePageTitle('Dashboard');
  const { user } = useAuth();
  const favorites = useListsStore((s) => s.favorites);
  const watchlist = useListsStore((s) => s.watchlist);
  const status = useListsStore((s) => s.status);
  const error = useListsStore((s) => s.error);
  const fetchLists = useListsStore((s) => s.fetchLists);
  const [reviewSummary, setReviewSummary] = useState(null);

  // Derived data: computed from the store, never stored separately
  const stats = useMemo(() => {
    const avgRating = favorites.length
      ? (favorites.reduce((sum, m) => sum + Number(m.rating), 0) / favorites.length).toFixed(1)
      : '—';
    const queueMinutes = watchlist.reduce((sum, m) => sum + (m.runtime || 0), 0);
    const saved = [...new Map([...favorites, ...watchlist].map((m) => [m.id, m])).values()];
    return { avgRating, queueMinutes, genres: topGenres(saved) };
  }, [favorites, watchlist]);

  if (status === 'idle' || status === 'loading') return <LoadingSpinner />;
  if (status === 'failed') return <ErrorMessage message={error} onRetry={fetchLists} />;

  const maxGenreCount = stats.genres[0]?.[1] || 1;

  return (
    <div className="dashboard">
      <header className="account__header">
        <h1>Welcome back, {user.name.split(' ')[0]}</h1>
        <p>Here's a snapshot of your Clypse library.</p>
      </header>

      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-card__value">{favorites.length}</span>
          <span className="stat-card__label">Favorites</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__value">{watchlist.length}</span>
          <span className="stat-card__label">On your watchlist</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__value">{stats.avgRating}</span>
          <span className="stat-card__label">Avg. rating of favorites</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__value">{stats.queueMinutes ? formatMinutes(stats.queueMinutes) : '—'}</span>
          <span className="stat-card__label">Watchlist runtime</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__value">{reviewSummary ? reviewSummary.count : '—'}</span>
          <span className="stat-card__label">Reviews posted</span>
        </div>
      </div>

      <section className="panel">
        <h2>Your taste</h2>
        {stats.genres.length === 0 ? (
          <p className="panel__empty">
            Save a few movies and your favorite genres will show up here. <Link to="/browse">Start browsing</Link>
          </p>
        ) : (
          <ul className="bars">
            {stats.genres.map(([genre, count]) => (
              <li key={genre} className="bars__row">
                <span className="bars__label">{genre}</span>
                <span className="bars__track">
                  <span className="bars__fill" style={{ width: `${(count / maxGenreCount) * 100}%` }} />
                </span>
                <span className="bars__count">{count}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="dashboard__rows">
        <MovieCarousel title="Recently favorited" movies={favorites.slice(0, 10)} />
        <MovieCarousel title="Up next on your watchlist" movies={watchlist.slice(0, 10)} />
      </div>

      <UserReviewsManager
        title="Reviews posted"
        subtitle="Every review you have written across Clypse. Edit or delete any review right here."
        onSummaryChange={setReviewSummary}
      />
    </div>
  );
}
