import { render, screen, within } from '@testing-library/react';
import StreamScout, {
  getPlatformsForMovie,
  STREAMING_PLATFORMS
} from '../components/StreamScout.jsx';

const EXPECTED_PLATFORMS = [
  ['Netflix', 'https://www.netflix.com/'],
  ['Amazon Prime Video', 'https://www.primevideo.com/'],
  ['Disney+', 'https://www.disneyplus.com/'],
  ['Hulu', 'https://www.hulu.com/'],
  ['Apple TV+', 'https://tv.apple.com/'],
  ['HBO Max', 'https://www.hbomax.com/'],
  ['Peacock', 'https://www.peacocktv.com/'],
  ['Paramount+', 'https://www.paramountplus.com/'],
  ['YouTube Movies', 'https://www.youtube.com/movies'],
  ['JioHotstar', 'https://www.jiohotstar.com/']
];

describe('StreamScout', () => {
  test('shows the tagline and only the selected movie platforms', () => {
    const movieId = 1;
    const selected = getPlatformsForMovie(movieId);
    render(<StreamScout movieId={movieId} />);

    expect(screen.getByRole('heading', { name: 'StreamScout' })).toBeInTheDocument();
    expect(screen.getByText('Find your next destination for entertainment.')).toBeInTheDocument();
    expect(screen.getByText('Explore your favourite streaming destinations and find where your next story begins.')).toBeInTheDocument();
    expect(selected.length).toBeGreaterThanOrEqual(1);
    expect(selected.length).toBeLessThanOrEqual(3);
    expect(screen.getAllByRole('link')).toHaveLength(selected.length);

    for (const platform of selected) {
      const link = screen.getByRole('link', {
        name: `Visit ${platform.name} official website (opens in a new tab)`
      });
      expect(link).toHaveAttribute('href', platform.url);
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      expect(within(link).getByRole('img', { name: `${platform.name} logo` })).toHaveAttribute(
        'src',
        platform.logo
      );
    }
  });

  test('assigns stable, varied combinations of one to three platforms by movie ID', () => {
    const combinations = new Map();
    const platformCounts = { 1: 0, 2: 0, 3: 0 };
    const assignedPlatforms = new Set();

    for (let movieId = 1; movieId <= 100; movieId += 1) {
      const firstAssignment = getPlatformsForMovie(movieId);
      const refreshedAssignment = getPlatformsForMovie(String(movieId));
      const combination = firstAssignment.map(({ name }) => name).sort().join('|');

      expect(refreshedAssignment.map(({ name }) => name).sort()).toEqual(
        firstAssignment.map(({ name }) => name).sort()
      );
      expect(firstAssignment.length).toBeGreaterThanOrEqual(1);
      expect(firstAssignment.length).toBeLessThanOrEqual(3);
      combinations.set(combination, (combinations.get(combination) || 0) + 1);
      platformCounts[firstAssignment.length] += 1;
      firstAssignment.forEach(({ name }) => assignedPlatforms.add(name));
    }

    expect(combinations.size).toBeGreaterThanOrEqual(75);
    expect(Math.max(...combinations.values())).toBeLessThanOrEqual(2);
    expect(platformCounts[1]).toBe(20);
    expect(platformCounts[2]).toBe(55);
    expect(platformCounts[3]).toBe(25);
    expect(assignedPlatforms).toEqual(new Set(EXPECTED_PLATFORMS.map(([name]) => name)));
    expect(STREAMING_PLATFORMS).toHaveLength(EXPECTED_PLATFORMS.length);

    for (const [name, url] of EXPECTED_PLATFORMS) {
      expect(STREAMING_PLATFORMS.find((platform) => platform.name === name).url).toBe(url);
    }
  });
});
