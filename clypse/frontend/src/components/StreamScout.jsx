import { useMemo, useState } from 'react';

export const STREAMING_PLATFORMS = [
  {
    name: 'Netflix',
    url: 'https://www.netflix.com/',
    logo: 'https://cdn.simpleicons.org/netflix/E50914',
    accent: '#e50914',
    glow: 'rgba(229, 9, 20, 0.24)',
    fallback: 'N'
  },
  {
    name: 'Amazon Prime Video',
    url: 'https://www.primevideo.com/',
    logo: 'https://www.google.com/s2/favicons?domain=primevideo.com&sz=128',
    accent: '#00a8e0',
    glow: 'rgba(0, 168, 224, 0.24)',
    fallback: 'prime'
  },
  {
    name: 'Disney+',
    url: 'https://www.disneyplus.com/',
    logo: 'https://www.google.com/s2/favicons?domain=disneyplus.com&sz=128',
    accent: '#113ccf',
    glow: 'rgba(17, 60, 207, 0.25)',
    fallback: 'D+'
  },
  {
    name: 'Hulu',
    url: 'https://www.hulu.com/',
    logo: 'https://www.google.com/s2/favicons?domain=hulu.com&sz=128',
    accent: '#1ce783',
    glow: 'rgba(28, 231, 131, 0.2)',
    fallback: 'hulu'
  },
  {
    name: 'Apple TV+',
    url: 'https://tv.apple.com/',
    logo: 'https://cdn.simpleicons.org/appletv/D8D8DF',
    accent: '#d8d8df',
    glow: 'rgba(216, 216, 223, 0.2)',
    fallback: 'tv+'
  },
  {
    name: 'HBO Max',
    url: 'https://www.hbomax.com/',
    logo: 'https://cdn.simpleicons.org/hbomax/8D41FF',
    accent: '#8d41ff',
    glow: 'rgba(141, 65, 255, 0.25)',
    fallback: 'HBO'
  },
  {
    name: 'Peacock',
    url: 'https://www.peacocktv.com/',
    logo: 'https://www.google.com/s2/favicons?domain=peacocktv.com&sz=128',
    accent: '#f5c400',
    glow: 'rgba(245, 196, 0, 0.22)',
    fallback: 'P'
  },
  {
    name: 'Paramount+',
    url: 'https://www.paramountplus.com/',
    logo: 'https://cdn.simpleicons.org/paramountplus/0064FF',
    accent: '#0064ff',
    glow: 'rgba(0, 100, 255, 0.24)',
    fallback: 'P+'
  },
  {
    name: 'YouTube Movies',
    url: 'https://www.youtube.com/movies',
    logo: 'https://cdn.simpleicons.org/youtube/FF0033',
    accent: '#ff0033',
    glow: 'rgba(255, 0, 51, 0.22)',
    fallback: '▶'
  },
  {
    name: 'JioHotstar',
    url: 'https://www.jiohotstar.com/',
    logo: 'https://www.google.com/s2/favicons?domain=jiohotstar.com&sz=128',
    accent: '#6f4cff',
    glow: 'rgba(111, 76, 255, 0.24)',
    fallback: 'Jio'
  }
];

function hashSeed(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash = Math.imul(hash ^ value.charCodeAt(index), 16777619);
  }
  return hash >>> 0;
}

function createSeededRandom(seed) {
  let state = seed;
  return () => {
    state += 0x6D2B79F5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(items, random) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

function getCombinations(items, size) {
  const combinations = [];

  function collect(start, selected) {
    if (selected.length === size) {
      combinations.push(selected);
      return;
    }

    for (let index = start; index <= items.length - (size - selected.length); index += 1) {
      collect(index + 1, [...selected, items[index]]);
    }
  }

  collect(0, []);
  return combinations;
}

const assignmentBlocks = new Map();

function createAssignmentBlock(blockIndex) {
  const random = createSeededRandom(hashSeed(`clypse-streamscout-${blockIndex}`));
  const singles = STREAMING_PLATFORMS.map((platform) => [platform]);
  const pairs = getCombinations(STREAMING_PLATFORMS, 2);
  const triples = getCombinations(STREAMING_PLATFORMS, 3);

  return shuffle([
    ...singles,
    ...shuffle(singles, random).slice(0, 10),
    ...pairs,
    ...shuffle(pairs, random).slice(0, 10),
    ...shuffle(triples, random).slice(0, 25)
  ], random);
}

export function getPlatformsForMovie(movieId) {
  const id = Number(movieId);
  if (!Number.isSafeInteger(id) || id < 1) return [];

  const assignmentIndex = id - 1;
  const blockIndex = Math.floor(assignmentIndex / 100);
  if (!assignmentBlocks.has(blockIndex)) {
    assignmentBlocks.set(blockIndex, createAssignmentBlock(blockIndex));
  }

  return assignmentBlocks.get(blockIndex)[assignmentIndex % 100];
}

function PlatformCard({ platform }) {
  const [logoLoaded, setLogoLoaded] = useState(true);

  return (
    <a
      className="stream-scout__card"
      href={platform.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Visit ${platform.name} official website (opens in a new tab)`}
      style={{
        '--platform-accent': platform.accent,
        '--platform-glow': platform.glow
      }}
    >
      <span className="stream-scout__logo-wrap">
        {logoLoaded ? (
          <img
            className="stream-scout__logo"
            src={platform.logo}
            alt={`${platform.name} logo`}
            loading="lazy"
            onError={() => setLogoLoaded(false)}
          />
        ) : (
          <span className="stream-scout__logo-fallback" aria-hidden="true">
            {platform.fallback}
          </span>
        )}
      </span>
      <span className="stream-scout__name">{platform.name}</span>
      <svg
        className="stream-scout__external-icon"
        viewBox="0 0 20 20"
        aria-hidden="true"
      >
        <path d="M11 3h6v6M17 3 9 11M15 11v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h4" />
      </svg>
    </a>
  );
}

export default function StreamScout({ movieId }) {
  const platforms = useMemo(() => getPlatformsForMovie(movieId), [movieId]);

  return (
    <section className="stream-scout" aria-labelledby="stream-scout-title">
      <header className="stream-scout__header">
        <div>
          <span className="stream-scout__eyebrow">YOUR NEXT WATCH STARTS HERE</span>
          <h3 id="stream-scout-title">StreamScout</h3>
          <p>Find your next destination for entertainment.</p>
        </div>
      </header>

      <p className="stream-scout__note">
        Explore your favourite streaming destinations and find where your next story begins.
      </p>

      <div className="stream-scout__platforms">
        {platforms.map((platform) => (
          <PlatformCard key={platform.name} platform={platform} />
        ))}
      </div>
    </section>
  );
}
