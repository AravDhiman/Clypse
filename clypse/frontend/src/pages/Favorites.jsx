import { Link } from 'react-router-dom';
import MovieListPage from '../components/MovieListPage.jsx';
import { useListsStore } from '../store/useListsStore.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import HeartIcon from '../components/HeartIcon.jsx';

export default function Favorites() {
  usePageTitle('Favorites');
  const movies = useListsStore((s) => s.favorites);
  const status = useListsStore((s) => s.status);
  const error = useListsStore((s) => s.error);
  const fetchLists = useListsStore((s) => s.fetchLists);
  const clearFavorites = useListsStore((s) => s.clearFavorites);

  return (
    <MovieListPage
      title="Your Favorites"
      subtitle="Every movie you've loved, all in one place."
      movies={movies}
      status={status}
      error={error}
      onRetry={fetchLists}
      onClear={clearFavorites}
      clearedMessage="Favorites cleared"
      emptyState={{
        icon: <HeartIcon className="state-panel__heart" />,
        title: 'No favorites yet',
        message: 'Tap the heart on any movie to add it here.',
        action: <Link to="/browse" className="btn btn--primary">Browse movies</Link>
      }}
    />
  );
}
