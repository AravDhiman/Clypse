import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useListsStore } from '../store/useListsStore.js';
import HeartIcon from './HeartIcon.jsx';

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
      <HeartIcon filled={isFavorite} />
    </button>
  );
}
