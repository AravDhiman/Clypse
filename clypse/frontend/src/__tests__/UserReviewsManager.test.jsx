import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import UserReviewsManager from '../components/UserReviewsManager.jsx';
import Settings from '../pages/account/Settings.jsx';
import { reviewsApi } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ToastProvider } from '../context/ToastContext.jsx';
import { PreferencesProvider } from '../context/PreferencesContext.jsx';

jest.mock('../services/api.js', () => ({
  authApi: { changePassword: jest.fn() },
  reviewsApi: {
    listMine: jest.fn(),
    update: jest.fn(),
    remove: jest.fn()
  }
}));

jest.mock('../context/AuthContext.jsx', () => ({
  useAuth: jest.fn()
}));

const sampleReviews = [
  {
    id: 101,
    movie_id: 4,
    movie_title: 'Dune',
    poster_url: '/dune.jpg',
    release_date: '2021-10-22',
    genre: 'Sci-Fi, Adventure',
    rating: 9,
    body: 'Immense scale and unforgettable sound design.',
    created_at: '2026-12-01T00:00:00Z',
    updated_at: '2026-12-10T00:00:00Z'
  },
  {
    id: 102,
    movie_id: 9,
    movie_title: 'Arrival',
    poster_url: '/arrival.jpg',
    release_date: '2016-11-11',
    genre: 'Sci-Fi, Drama',
    rating: 10,
    body: 'Deeply moving sci-fi about language and time.',
    created_at: '2026-11-15T00:00:00Z',
    updated_at: '2026-11-20T00:00:00Z'
  }
];

function renderManager() {
  return render(
    <MemoryRouter>
      <PreferencesProvider>
        <ToastProvider>
          <UserReviewsManager />
        </ToastProvider>
      </PreferencesProvider>
    </MemoryRouter>
  );
}

describe('UserReviewsManager', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAuth.mockReturnValue({
      user: { id: 1, name: 'Aanya Verma', email: 'aanya@clypse.app' },
      isAuthenticated: true,
      updateProfile: jest.fn()
    });
  });

  test('renders all posted reviews and supports filtering by movie title', async () => {
    const user = userEvent.setup();
    reviewsApi.listMine.mockResolvedValue({
      reviews: sampleReviews,
      summary: { count: 2, average: 9.5 }
    });

    renderManager();

    expect(await screen.findByRole('link', { name: 'Dune' })).toHaveAttribute('href', '/movie/4');
    expect(screen.getByRole('link', { name: 'Arrival' })).toHaveAttribute('href', '/movie/9');
    expect(screen.getByText('2 reviews · Avg 9.5/10')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Filter your posted reviews'), 'Arrival');
    expect(screen.queryByRole('link', { name: 'Dune' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Arrival' })).toBeInTheDocument();
  });

  test('uses the custom dropdown to sort posted reviews by movie title', async () => {
    const user = userEvent.setup();
    reviewsApi.listMine.mockResolvedValue({
      reviews: sampleReviews,
      summary: { count: 2, average: 9.5 }
    });

    const { container } = renderManager();
    await screen.findByRole('link', { name: 'Dune' });
    expect(container.querySelector('select')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Sort your posted reviews: Recently updated' }));
    await user.click(screen.getByRole('option', { name: 'Movie A–Z' }));

    const titles = Array.from(container.querySelectorAll('.review-card__movie-title'))
      .map((link) => link.textContent);
    expect(titles).toEqual(['Arrival', 'Dune']);
  });

  test('edits any posted review inline without leaving the page', async () => {
    const user = userEvent.setup();
    reviewsApi.listMine.mockResolvedValue({
      reviews: [sampleReviews[0]],
      summary: { count: 1, average: 9 }
    });
    reviewsApi.update.mockResolvedValue({ success: true });

    renderManager();

    await user.click(await screen.findByRole('button', { name: 'Edit review' }));
    await user.click(screen.getByLabelText('Your rating (1–10)'));
    await user.click(screen.getByRole('option', { name: '10 / 10' }));
    const textarea = screen.getByLabelText('Your review');
    await user.clear(textarea);
    await user.type(textarea, 'Even better on a second watch in IMAX.');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => {
      expect(reviewsApi.update).toHaveBeenCalledWith(101, {
        rating: 10,
        body: 'Even better on a second watch in IMAX.'
      });
    });

    expect(await screen.findByText('Even better on a second watch in IMAX.')).toBeInTheDocument();
    expect(screen.getByText('10 / 10')).toBeInTheDocument();
  });

  test('deletes a review after modal confirmation and handles retry on error', async () => {
    const user = userEvent.setup();
    reviewsApi.listMine
      .mockRejectedValueOnce(new Error('Reviews unavailable'))
      .mockResolvedValueOnce({
        reviews: [sampleReviews[0]],
        summary: { count: 1, average: 9 }
      });
    reviewsApi.remove.mockResolvedValue({ success: true });

    renderManager();

    expect(await screen.findByText('Reviews unavailable')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    await user.click(await screen.findByRole('button', { name: 'Delete' }));
    expect(screen.getByRole('dialog', { name: 'Delete review for Dune?' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Yes, delete' }));

    await waitFor(() => {
      expect(reviewsApi.remove).toHaveBeenCalledWith(101);
    });
    expect(await screen.findByText(/haven't posted any reviews yet/i)).toBeInTheDocument();
  });

  test('renders posted reviews section on Profile Settings page', async () => {
    reviewsApi.listMine.mockResolvedValue({
      reviews: sampleReviews,
      summary: { count: 2, average: 9.5 }
    });

    render(
      <MemoryRouter>
        <PreferencesProvider>
          <ToastProvider>
            <Settings />
          </ToastProvider>
        </PreferencesProvider>
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: 'Your posted reviews' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Dune' })).toBeInTheDocument();
  });
});
