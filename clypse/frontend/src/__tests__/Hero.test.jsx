import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Hero from '../components/Hero.jsx';

jest.mock('../components/FavoriteButton.jsx', () => ({
  __esModule: true,
  default: () => null
}));

jest.mock('../components/WatchlistButton.jsx', () => ({
  __esModule: true,
  default: () => null
}));

const featuredMovies = [
  {
    id: 17,
    title: 'Blackout City',
    release_date: '2020-02-03',
    backdrop_url: 'https://placehold.co/1600x900/0a0a0a/2a2a2a?text=Blackout+City&font=playfair-display'
  },
  {
    id: 174,
    title: 'Love, with Receipts',
    release_date: '2023-10-05',
    backdrop_url: 'https://placehold.co/1600x900/141414/e8c468?text=Love%2C+with+Receipts&font=playfair-display'
  }
];

test.each(featuredMovies)('$title uses a shared, accessible decorative title layer', (movie) => {
  const { container } = render(
    <MemoryRouter>
      <Hero movie={movie} />
    </MemoryRouter>
  );

  const heading = screen.getByRole('heading', { name: movie.title });
  const decorativeTitle = container.querySelector('.hero__title-backdrop');
  const backdrop = container.querySelector('.hero__backdrop img');

  expect(heading).toBeInTheDocument();
  expect(heading).toHaveClass('hero__title-context');
  expect(decorativeTitle).toHaveTextContent(movie.title);
  expect(decorativeTitle).toHaveAttribute('aria-hidden', 'true');
  expect(backdrop.getAttribute('src')).not.toContain('text=');
  const backdropColors = new URL(backdrop.getAttribute('src')).pathname.split('/').slice(2);
  expect(backdropColors[0]).toBe(backdropColors[1]);
});
