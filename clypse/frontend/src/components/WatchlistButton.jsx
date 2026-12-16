import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useListsStore } from '../store/useListsStore.js';

export default function WatchlistButton({ movie, size = 'md', className = '' }) {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const inWatchlist = useListsStore((s) => s.watchlistIds.has(movie.id));
  const toggleWatchlist = useListsStore((s) => s.toggleWatchlist);

  const handleClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      showToast('Log in to build a watchlist');
      navigate('/login');
      return;
    }

    try {
      const nowInList = await toggleWatchlist(movie);
      showToast(nowInList ? 'Added to Watchlist ✓' : 'Removed from Watchlist');
    } catch (err) {
      showToast(err.message || 'Something went wrong');
    }
  };

  return (
    <button
      type="button"
      className={`icon-btn icon-btn--${size} ${inWatchlist ? 'icon-btn--active' : ''} ${className}`}
      onClick={handleClick}
      aria-pressed={inWatchlist}
      aria-label={inWatchlist ? 'Remove from watchlist' : 'Add to watchlist'}
      title={inWatchlist ? 'Remove from watchlist' : 'Add to watchlist'}
    >
      {inWatchlist ? (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M5 12.5 10 17l9-10" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M12 5v14M5 12h14" strokeLinecap="round"/>
        </svg>
      )}
    </button>
  );
}
