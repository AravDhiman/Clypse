import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Favorites from '../pages/Favorites.jsx';
import { ToastProvider } from '../context/ToastContext.jsx';
import { useListsStore } from '../store/useListsStore.js';

jest.mock('../store/useListsStore.js', () => ({
  useListsStore: jest.fn()
}));

describe('Favorites page heart icon', () => {
  beforeEach(() => {
    useListsStore.mockImplementation((selector) =>
      selector({
        favorites: [],
        status: 'succeeded',
        error: null,
        fetchLists: jest.fn(),
        clearFavorites: jest.fn()
      })
    );
  });

  test('renders the shared SVG heart in the empty state', () => {
    const { container } = render(
      <MemoryRouter>
        <ToastProvider>
          <Favorites />
        </ToastProvider>
      </MemoryRouter>
    );

    expect(screen.getByText('No favorites yet')).toBeInTheDocument();
    const heart = container.querySelector('.state-panel__heart');
    expect(heart).toHaveAttribute('viewBox', '0 0 24 24');
    expect(heart.querySelector('path')).toHaveAttribute('d');
  });
});
