import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import Search from '../pages/Search.jsx';
import Browse from '../pages/Browse.jsx';
import { moviesApi } from '../services/api.js';
import { PreferencesProvider } from '../context/PreferencesContext.jsx';
import { AuthProvider } from '../context/AuthContext.jsx';
import { ToastProvider } from '../context/ToastContext.jsx';

jest.mock('../services/api.js', () => ({
  authApi: { me: jest.fn() },
  moviesApi: {
    search: jest.fn(),
    getAll: jest.fn(),
    getGenres: jest.fn()
  }
}));

function renderWithProviders(ui, initialEntries = ['/']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <PreferencesProvider>
        <AuthProvider>
          <ToastProvider>{ui}</ToastProvider>
        </AuthProvider>
      </PreferencesProvider>
    </MemoryRouter>
  );
}

describe('Search and Browse async states', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('Search debounces typing, displays error state, and supports retry', async () => {
    jest.useFakeTimers();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    moviesApi.search
      .mockRejectedValueOnce(new Error('Search service timed out'))
      .mockResolvedValueOnce({
        movies: [
          {
            id: 4,
            title: 'Dune',
            rating: 8.2,
            genre: 'Sci-Fi',
            release_date: '2021-10-22',
            poster_url: '/dune.jpg'
          }
        ]
      });

    renderWithProviders(<Search />, ['/search']);
    expect(screen.getByText('Start typing to search')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Search movies'), 'Dune');
    expect(moviesApi.search).not.toHaveBeenCalled();

    await act(async () => {
      jest.advanceTimersByTime(450);
    });

    expect(await screen.findByText('Search service timed out')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Dune')).toBeInTheDocument();
    expect(screen.getByText(/1 result for/i)).toBeInTheDocument();
    jest.useRealTimers();
  });

  test('Browse renders genre chips, updates sort order, and handles empty state', async () => {
    const user = userEvent.setup();
    moviesApi.getGenres.mockResolvedValue({ genres: ['Action', 'Sci-Fi'] });
    moviesApi.getAll
      .mockResolvedValueOnce({
        movies: [
          {
            id: 1,
            title: 'Arrival',
            rating: 7.9,
            genre: 'Sci-Fi',
            release_date: '2016-11-11',
            poster_url: '/arrival.jpg'
          }
        ],
        pagination: { page: 1, totalPages: 1 }
      })
      .mockResolvedValueOnce({
        movies: [],
        pagination: { page: 1, totalPages: 1 }
      });

    renderWithProviders(<Browse />, ['/browse']);

    expect(await screen.findByText('Arrival')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'Action' }));

    await waitFor(() => {
      expect(moviesApi.getAll).toHaveBeenLastCalledWith({
        genre: 'Action',
        sort: 'popularity',
        page: 1,
        limit: 20
      });
    });
    expect(await screen.findByText('No movies found')).toBeInTheDocument();
  });
});
