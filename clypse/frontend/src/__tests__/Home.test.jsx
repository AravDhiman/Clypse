import { render, screen } from '@testing-library/react';
import Home from '../pages/Home.jsx';
import { moviesApi } from '../services/api.js';

jest.mock('../services/api.js', () => ({
  moviesApi: {
    getAll: jest.fn(),
    getRandom: jest.fn()
  }
}));

jest.mock('../components/Hero.jsx', () => ({
  __esModule: true,
  default: ({ movie }) => require('react').createElement('section', null, movie?.title)
}));

jest.mock('../components/MovieCarousel.jsx', () => ({
  __esModule: true,
  default: () => null
}));

describe('Home featured movie', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    sessionStorage.clear();
    moviesApi.getAll.mockResolvedValue({ movies: [] });
  });

  test('keeps the featured movie on rerenders and avoids it on the next page load', async () => {
    const firstMovie = { id: 701, title: 'The First Featured Story' };
    const nextMovie = { id: 702, title: 'A Different Featured Story' };
    moviesApi.getRandom.mockImplementation((params = {}) => Promise.resolve({
      movie: params.excludeId === String(firstMovie.id) ? nextMovie : firstMovie
    }));

    const firstHome = render(<Home />);
    expect(await screen.findByText(firstMovie.title)).toBeInTheDocument();
    expect(sessionStorage.getItem('clypse_last_featured_movie_id')).toBe(String(firstMovie.id));

    firstHome.rerender(<Home />);
    expect(moviesApi.getRandom).toHaveBeenCalledTimes(1);
    expect(screen.getByText(firstMovie.title)).toBeInTheDocument();

    firstHome.unmount();
    render(<Home />);
    expect(await screen.findByText(nextMovie.title)).toBeInTheDocument();
    expect(moviesApi.getRandom).toHaveBeenLastCalledWith(
      { excludeId: String(firstMovie.id) },
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    );
  });
});
