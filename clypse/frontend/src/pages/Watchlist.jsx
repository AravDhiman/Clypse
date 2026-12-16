import { Link } from 'react-router-dom';
import MovieListPage from '../components/MovieListPage.jsx';
import { useListsStore } from '../store/useListsStore.js';
import { usePageTitle } from '../hooks/usePageTitle.js';

export default function Watchlist() {
  usePageTitle('Watchlist');
  const movies = useListsStore((s) => s.watchlist);
  const status = useListsStore((s) => s.status);
  const error = useListsStore((s) => s.error);
  const fetchLists = useListsStore((s) => s.fetchLists);
  const clearWatchlist = useListsStore((s) => s.clearWatchlist);

  return (
    <MovieListPage
      title="Your Watchlist"
      subtitle="Movies you've saved to watch later."
      movies={movies}
      status={status}
      error={error}
      onRetry={fetchLists}
      onClear={clearWatchlist}
      clearedMessage="Watchlist cleared"
      emptyState={{
        icon: '+',
        title: 'Your watchlist is empty',
        message: 'Add movies to keep track of what to watch next.',
        action: <Link to="/browse" className="btn btn--primary">Browse movies</Link>
      }}
    />
  );
}
