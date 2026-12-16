import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useListsStore } from '../store/useListsStore.js';

export default function FavoriteButton({ movie, size = 'md', className = '' }) {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  // Selector subscribes this button to ONE boolean, so other cards don't re-render
  const isFavorite = useListsStore((s) => s.favoriteIds.has(movie.id));
  const toggleFavorite = useListsStore((s) => s.toggleFavorite);

  const handleClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      showToast('Log in to save favorites');
      navigate('/login');
      return;
    }

    try {
      const nowFavorite = await toggleFavorite(movie);
      showToast(
        nowFavorite ? 'Added to Favorites' : 'Removed from Favorites',
        'default',
        nowFavorite ? 'favorite-added' : 'favorite-removed'
      );
    } catch (err) {
      showToast(err.message || 'Something went wrong');
    }
  };

  return (
    <button
      type="button"
      className={`icon-btn icon-btn--${size} ${isFavorite ? 'icon-btn--active' : ''} ${className}`}
      onClick={handleClick}
      aria-pressed={isFavorite}
      aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
      title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
    >
      <svg viewBox="0 0 24 24" fill={isFavorite ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8">
        <path d="M12 20.6s-7.6-4.7-10.2-9.1C0.2 8.4 1.3 4.9 4.6 3.9c2.1-.6 4.2.3 5.4 2.1 1.2-1.8 3.3-2.7 5.4-2.1 3.3 1 4.4 4.5 2.8 7.6C19.6 15.9 12 20.6 12 20.6z"/>
      </svg>
    </button>
  );
}
