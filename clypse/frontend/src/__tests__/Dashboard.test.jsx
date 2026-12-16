import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import Dashboard from '../pages/account/Dashboard.jsx';
import { useListsStore } from '../store/useListsStore.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ToastProvider } from '../context/ToastContext.jsx';
import { reviewsApi } from '../services/api.js';

jest.mock('../context/AuthContext.jsx', () => ({
  useAuth: jest.fn()
}));

jest.mock('../services/api.js', () => ({
  reviewsApi: {
    listMine: jest.fn(),
    update: jest.fn(),
    remove: jest.fn()
  }
}));

function renderDashboard() {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <Dashboard />
      </ToastProvider>
    </MemoryRouter>
  );
}

describe('Dashboard integration', () => {
  beforeEach(() => {
    useAuth.mockReturnValue({
      user: { id: 1, name: 'Aarav Sharma', email: 'aarav@clypse.app' },
      isAuthenticated: true
    });
    reviewsApi.listMine.mockResolvedValue({
      reviews: [],
      summary: { count: 0, average: null }
    });
    useListsStore.setState({
      favorites: [],
      watchlist: [],
      favoriteIds: new Set(),
      watchlistIds: new Set(),
      status: 'idle',
      error: null,
      fetchLists: jest.fn()
    });
  });

  test('shows loading indicator while lists are loading', () => {
    useListsStore.setState({ status: 'loading' });
    renderDashboard();
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();
  });

  test('renders error state with working retry action when lists fail to load', async () => {
    const user = userEvent.setup();
    const fetchLists = jest.fn();
    useListsStore.setState({ status: 'failed', error: 'Connection lost', fetchLists });

    renderDashboard();
    expect(screen.getByText('Connection lost')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(fetchLists).toHaveBeenCalledTimes(1);
  });

  test('computes library statistics, taste breakdown, and carousels when loaded', async () => {
    const sciFi = {
      id: 1,
      title: 'Interstellar',
      rating: 8.7,
      runtime: 169,
      genre: 'Sci-Fi, Drama',
      release_date: '2014-11-07',
      poster_url: '/p1.jpg'
    };
    const thriller = {
      id: 2,
      title: 'Prisoners',
      rating: 8.1,
      runtime: 153,
      genre: 'Thriller, Drama',
      release_date: '2013-09-20',
      poster_url: '/p2.jpg'
    };

    useListsStore.setState({
      status: 'succeeded',
      favorites: [sciFi, thriller],
      watchlist: [sciFi],
      favoriteIds: new Set([1, 2]),
      watchlistIds: new Set([1])
    });

    renderDashboard();

    expect(screen.getByRole('heading', { name: 'Welcome back, Aarav' })).toBeInTheDocument();
    const favoritesCard = screen.getByText('Favorites').closest('.stat-card');
    expect(within(favoritesCard).getByText('2')).toBeInTheDocument();
    expect(screen.getByText('8.4')).toBeInTheDocument();
    expect(screen.getByText('2h 49m')).toBeInTheDocument();
    expect(screen.getByText('Drama')).toBeInTheDocument();
    expect(screen.getByText('Recently favorited')).toBeInTheDocument();
    expect(screen.getByText('Up next on your watchlist')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Reviews posted' })).toBeInTheDocument();
  });

  test('shows helpful empty-taste prompt when user has no saved films', () => {
    useListsStore.setState({ status: 'succeeded', favorites: [], watchlist: [] });
    renderDashboard();
    expect(screen.getByText(/Save a few movies/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Start browsing' })).toHaveAttribute('href', '/browse');
  });
});
