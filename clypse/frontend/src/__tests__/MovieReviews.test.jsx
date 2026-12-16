import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import MovieReviews from '../components/MovieReviews.jsx';
import { reviewsApi } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ToastProvider } from '../context/ToastContext.jsx';

jest.mock('../services/api.js', () => ({
  reviewsApi: {
    list: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn()
  }
}));

jest.mock('../context/AuthContext.jsx', () => ({
  useAuth: jest.fn()
}));

function renderReviews(movieId = '12') {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <MovieReviews movieId={movieId} />
      </ToastProvider>
    </MemoryRouter>
  );
}

describe('MovieReviews CRUD workflow', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('prompts guests to log in and renders existing public reviews', async () => {
    useAuth.mockReturnValue({ isAuthenticated: false, user: null });
    reviewsApi.list.mockResolvedValue({
      reviews: [
        {
          id: 10,
          author: 'Maya',
          rating: 9,
          body: 'Atmospheric pacing and a memorable score.',
          created_at: '2026-10-01T00:00:00Z'
        }
      ],
      mine: null,
      summary: { count: 1, average: 9 },
      pagination: { page: 1, totalPages: 1 }
    });

    renderReviews();

    expect(await screen.findByText(/Average rating 9\/10/i)).toBeInTheDocument();
    expect(screen.getByText('Maya')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login');
  });

  test('keeps seeded reviewer details and ratings without a sample badge', async () => {
    useAuth.mockReturnValue({ isAuthenticated: false, user: null });
    reviewsApi.list.mockResolvedValue({
      reviews: [
        {
          id: 12,
          author: 'Mira Frame',
          rating: 8,
          body: 'The premise pays off, and the final act stayed with me.',
          is_demo: 1,
          created_at: '2026-03-04T00:00:00Z'
        }
      ],
      mine: null,
      summary: { count: 4, average: 7.5 },
      pagination: { page: 1, totalPages: 1 }
    });

    renderReviews();

    expect(await screen.findByText('Mira Frame')).toBeInTheDocument();
    expect(screen.queryByText('Sample review')).not.toBeInTheDocument();
    expect(screen.queryByRole('note')).not.toBeInTheDocument();
    expect(screen.queryByText(/fictional demonstration content/i)).not.toBeInTheDocument();
    expect(screen.getByRole('img', { name: '4 out of 5 stars' })).toBeInTheDocument();
    expect(screen.getByText('MF')).toBeInTheDocument();
    expect(screen.getByText('Mar 4, 2026')).toBeInTheDocument();
    expect(screen.getByText(/4 reviews · Average rating 7.5\/10/i)).toBeInTheDocument();
  });

  test('validates and submits a new review when authenticated', async () => {
    const user = userEvent.setup();
    useAuth.mockReturnValue({ isAuthenticated: true, user: { id: 3, name: 'Kabir' } });
    reviewsApi.list
      .mockResolvedValueOnce({
        reviews: [],
        mine: null,
        summary: { count: 0, average: null },
        pagination: { page: 1, totalPages: 1 }
      })
      .mockResolvedValueOnce({
        reviews: [
          {
            id: 21,
            author: 'Kabir',
            rating: 8,
            body: 'Crisp cinematography and tight storytelling.',
            created_at: '2026-12-10T00:00:00Z'
          }
        ],
        mine: {
          id: 21,
          author: 'Kabir',
          rating: 8,
          body: 'Crisp cinematography and tight storytelling.'
        },
        summary: { count: 1, average: 8 },
        pagination: { page: 1, totalPages: 1 }
      });
    reviewsApi.create.mockResolvedValue({ success: true });

    renderReviews();

    await screen.findByText('Write a review');
    await user.click(screen.getByRole('button', { name: 'Publish review' }));
    expect(screen.getByText('Rating is required.')).toBeInTheDocument();
    expect(screen.getByText('Review is required.')).toBeInTheDocument();
    expect(reviewsApi.create).not.toHaveBeenCalled();

    await user.click(screen.getByLabelText('Your rating (1–10)'));
    await user.click(screen.getByRole('option', { name: '8 / 10' }));
    await user.type(screen.getByLabelText('Your review'), 'Crisp cinematography and tight storytelling.');
    await user.click(screen.getByRole('button', { name: 'Publish review' }));

    await waitFor(() => {
      expect(reviewsApi.create).toHaveBeenCalledWith('12', {
        rating: 8,
        body: 'Crisp cinematography and tight storytelling.'
      });
    });
    expect(await screen.findByText('Your review')).toBeInTheDocument();
  });

  test('allows editing and deleting own review with confirmation modal', async () => {
    const user = userEvent.setup();
    useAuth.mockReturnValue({ isAuthenticated: true, user: { id: 3, name: 'Kabir' } });
    reviewsApi.list.mockResolvedValue({
      reviews: [
        {
          id: 21,
          author: 'Kabir',
          rating: 8,
          body: 'Crisp cinematography and tight storytelling.',
          created_at: '2026-12-10T00:00:00Z'
        }
      ],
      mine: {
        id: 21,
        author: 'Kabir',
        rating: 8,
        body: 'Crisp cinematography and tight storytelling.'
      },
      summary: { count: 1, average: 8 },
      pagination: { page: 1, totalPages: 1 }
    });
    reviewsApi.update.mockResolvedValue({ success: true });
    reviewsApi.remove.mockResolvedValue({ success: true });

    renderReviews();

    await user.click(await screen.findByRole('button', { name: 'Edit review' }));
    const textarea = screen.getByLabelText('Your review');
    await user.clear(textarea);
    await user.type(textarea, 'Rewatched it and loved the ending even more.');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => {
      expect(reviewsApi.update).toHaveBeenCalledWith(21, {
        rating: 8,
        body: 'Rewatched it and loved the ending even more.'
      });
    });

    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(screen.getByRole('dialog', { name: 'Delete your review?' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Yes, delete' }));

    await waitFor(() => {
      expect(reviewsApi.remove).toHaveBeenCalledWith(21);
    });
  });

  test('shows a paginated load error and retries without hiding the previous reviews', async () => {
    const user = userEvent.setup();
    useAuth.mockReturnValue({ isAuthenticated: false, user: null });
    const firstPage = {
      reviews: [
        {
          id: 10,
          author: 'Maya',
          rating: 9,
          body: 'Atmospheric pacing and a memorable score.',
          created_at: '2026-10-01T00:00:00Z'
        }
      ],
      mine: null,
      summary: { count: 6, average: 8.5 },
      pagination: { page: 1, totalPages: 2 }
    };
    reviewsApi.list
      .mockResolvedValueOnce(firstPage)
      .mockRejectedValueOnce(new Error('Could not load this page'))
      .mockResolvedValueOnce({
        ...firstPage,
        reviews: [
          {
            id: 11,
            author: 'Ari',
            rating: 8,
            body: 'A thoughtful follow-up review.',
            created_at: '2026-10-02T00:00:00Z'
          }
        ],
        pagination: { page: 2, totalPages: 2 }
      });

    renderReviews();

    expect(await screen.findByText('Maya')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByText('Could not load this page')).toBeInTheDocument();
    expect(screen.getByText('Maya')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Ari')).toBeInTheDocument();
    expect(screen.queryByText('Could not load this page')).not.toBeInTheDocument();
    expect(reviewsApi.list).toHaveBeenLastCalledWith(
      '12',
      { page: 2, limit: 5 },
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    );
  });
});
