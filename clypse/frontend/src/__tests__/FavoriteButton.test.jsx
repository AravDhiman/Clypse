import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import FavoriteButton from '../components/FavoriteButton.jsx';
import { ToastProvider } from '../context/ToastContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useListsStore } from '../store/useListsStore.js';

jest.mock('../context/AuthContext.jsx', () => ({
  useAuth: jest.fn()
}));

jest.mock('../store/useListsStore.js', () => ({
  useListsStore: jest.fn()
}));

function renderFavoriteButton(isFavorite, toggleFavorite) {
  useAuth.mockReturnValue({ isAuthenticated: true });
  useListsStore.mockImplementation((selector) =>
    selector({ favoriteIds: new Set(isFavorite ? [42] : []), toggleFavorite })
  );

  return render(
    <MemoryRouter>
      <ToastProvider>
        <FavoriteButton movie={{ id: 42, title: 'Test Movie' }} />
      </ToastProvider>
    </MemoryRouter>
  );
}

describe('FavoriteButton notification icon', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('shows an animated gold heart after adding a favorite', async () => {
    const user = userEvent.setup();
    const toggleFavorite = jest.fn().mockResolvedValue(true);

    renderFavoriteButton(false, toggleFavorite);
    await user.click(screen.getByRole('button', { name: 'Add to favorites' }));

    expect(screen.getByText('Added to Favorites')).toBeInTheDocument();
    const buttonPath = screen.getByRole('button', { name: 'Add to favorites' }).querySelector('path');
    const toastHeart = document.querySelector('.toast__icon--favorite-added');
    expect(toastHeart).toHaveAttribute('fill', 'currentColor');
    expect(toastHeart.querySelector('path')).toHaveAttribute('d', buttonPath.getAttribute('d'));
    expect(toastHeart).toHaveAttribute('viewBox', '0 0 24 24');
    expect(screen.queryByText(/❤️/)).not.toBeInTheDocument();
  });

  test('shows a matching gold outline heart after removing a favorite', async () => {
    const user = userEvent.setup();
    const toggleFavorite = jest.fn().mockResolvedValue(false);

    renderFavoriteButton(true, toggleFavorite);
    await user.click(screen.getByRole('button', { name: 'Remove from favorites' }));

    expect(screen.getByText('Removed from Favorites')).toBeInTheDocument();
    expect(document.querySelector('.toast__icon--favorite-removed')).toHaveAttribute('fill', 'none');
  });
});
