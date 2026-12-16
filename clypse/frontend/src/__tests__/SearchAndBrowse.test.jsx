import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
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
        pagination: { page: 1, total: 184, totalPages: 1 }
      })
      .mockResolvedValueOnce({
        movies: [],
        pagination: { page: 1, total: 0, totalPages: 1 }
      });

    renderWithProviders(<Browse />, ['/browse']);

    expect(await screen.findByText('Arrival')).toBeInTheDocument();
    expect(await screen.findByText('Explore 184 movies')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Action' }));

    await waitFor(() => {
      expect(moviesApi.getAll).toHaveBeenLastCalledWith({
        q: '',
        genres: 'Action',
        sort: 'popularity',
        order: 'desc',
        page: 1,
        limit: 20
      });
    });
    expect(await screen.findByText('No movies found')).toBeInTheDocument();
    expect(screen.getByText('Explore 0 movies')).toBeInTheDocument();
  });

  test('Browse count and request include the intersection of search and genre filters', async () => {
    moviesApi.getGenres.mockResolvedValue({ genres: ['Action', 'Drama'] });
    moviesApi.getAll.mockResolvedValue({
      movies: [
        {
          id: 8,
          title: 'Harbor of Ash',
          rating: 7.6,
          genre: 'Action, Drama',
          release_date: '2024-01-15',
          poster_url: '/harbor.jpg'
        }
      ],
      pagination: { page: 1, total: 3, totalPages: 1 }
    });

    renderWithProviders(<Browse />, ['/browse?q=harbor&genre=Action']);

    expect(await screen.findByText('Explore 3 movies')).toBeInTheDocument();
    expect(moviesApi.getAll).toHaveBeenCalledWith({
      q: 'harbor',
      genres: 'Action',
      sort: 'popularity',
      order: 'desc',
      page: 1,
      limit: 20
    });
  });

  test('changing Browse search updates the filtered total', async () => {
    jest.useFakeTimers();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    moviesApi.getGenres.mockResolvedValue({ genres: [] });
    moviesApi.getAll
      .mockResolvedValueOnce({
        movies: [],
        pagination: { page: 1, total: 120, totalPages: 6 }
      })
      .mockResolvedValueOnce({
        movies: [],
        pagination: { page: 1, total: 12, totalPages: 1 }
      });

    renderWithProviders(<Browse />, ['/browse']);
    expect(await screen.findByText('Explore 120 movies')).toBeInTheDocument();

    await user.type(screen.getByRole('textbox', { name: 'Search Browse results' }), 'ember');
    await act(async () => {
      jest.advanceTimersByTime(350);
    });

    expect(await screen.findByText('Explore 12 movies')).toBeInTheDocument();
    expect(moviesApi.getAll).toHaveBeenLastCalledWith({
      q: 'ember',
      genres: '',
      sort: 'popularity',
      order: 'desc',
      page: 1,
      limit: 20
    });
    jest.useRealTimers();
  });

  test('clearing search and genre together restores the unfiltered catalog count', async () => {
    moviesApi.getGenres.mockResolvedValue({ genres: ['Action'] });
    moviesApi.getAll.mockResolvedValue({
      movies: [],
      pagination: { page: 1, total: 240, totalPages: 12 }
    });

    renderWithProviders(<Browse />, ['/browse?q=ember&genre=Action']);
    expect(await screen.findByText('Explore 240 movies')).toBeInTheDocument();

    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
      fireEvent.click(screen.getByRole('button', { name: 'Clear all' }));
    });

    await waitFor(() => {
      expect(screen.getByText('Explore 240 movies')).toBeInTheDocument();
      expect(moviesApi.getAll).toHaveBeenLastCalledWith({
        q: '',
        genres: '',
        sort: 'popularity',
        order: 'desc',
        page: 1,
        limit: 20
      });
    });
    expect(screen.getByRole('textbox', { name: 'Search Browse results' })).toHaveValue('');
  });

  test('selecting multiple genres applies an OR filter without losing search or sort state', async () => {
    const user = userEvent.setup();
    moviesApi.getGenres.mockResolvedValue({ genres: ['Action', 'Adventure', 'Drama'] });
    moviesApi.getAll.mockResolvedValue({
      movies: [
        {
          id: 8,
          title: 'Harbor of Ash',
          rating: 7.6,
          genre: 'Action, Adventure',
          release_date: '2024-01-15',
          poster_url: '/harbor.jpg'
        }
      ],
      pagination: { page: 1, total: 1, totalPages: 1 }
    });

    renderWithProviders(<Browse />, ['/browse?q=harbor&sort=rating&order=desc']);

    expect(await screen.findByText('Explore 1 movie')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Action' }));
    await user.click(screen.getByRole('button', { name: 'Adventure' }));

    await waitFor(() => {
      expect(moviesApi.getAll).toHaveBeenLastCalledWith({
        q: 'harbor',
        genres: 'Action,Adventure',
        sort: 'rating',
        order: 'desc',
        page: 1,
        limit: 20
      });
    });
    expect(screen.getByRole('button', { name: 'Action' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Adventure' })).toHaveAttribute('aria-pressed', 'true');
    expect(await screen.findByText('Explore 1 movie')).toBeInTheDocument();
    expect(screen.getAllByText('Harbor of Ash')).toHaveLength(1);
  });

  test('all Browse sort choices update the request and retain active filters', async () => {
    const user = userEvent.setup();
    moviesApi.getGenres.mockResolvedValue({ genres: ['Action'] });
    moviesApi.getAll.mockResolvedValue({
      movies: [],
      pagination: { page: 1, total: 0, totalPages: 1 }
    });

    renderWithProviders(<Browse />, ['/browse?q=ember&genre=Action']);
    await screen.findByText('Explore 0 movies');

    const sortCases = [
      ['Top Rated', 'rating', 'desc'],
      ['Newest', 'newest', 'desc'],
      ['A–Z', 'title', 'asc'],
      ['Most Popular', 'popularity', 'desc']
    ];

    for (const [label, sort, order] of sortCases) {
      await user.click(screen.getByRole('button', { name: /Sort movies:/i }));
      await user.click(screen.getByRole('option', { name: label }));
      await waitFor(() => {
        expect(moviesApi.getAll).toHaveBeenLastCalledWith({
          q: 'ember',
          genres: 'Action',
          sort,
          order,
          page: 1,
          limit: 20
        });
      });
    }
  });
});
