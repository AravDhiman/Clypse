import { useMemo } from 'react';
import Hero from '../components/Hero.jsx';
import MovieCarousel from '../components/MovieCarousel.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { moviesApi } from '../services/api.js';
import { usePageTitle } from '../hooks/usePageTitle.js';

const LAST_FEATURED_MOVIE_KEY = 'clypse_last_featured_movie_id';

function fetchHomeData(signal) {
  const previousId = sessionStorage.getItem(LAST_FEATURED_MOVIE_KEY);
  const featuredRequest = moviesApi
    .getRandom(previousId ? { excludeId: previousId } : {}, { signal })
    .then((response) => {
      if (response.movie?.id) {
        sessionStorage.setItem(LAST_FEATURED_MOVIE_KEY, String(response.movie.id));
      }
      return response;
    });

  return Promise.all([
    featuredRequest,
    moviesApi.getAll({ sort: 'popularity', limit: 12 }, { signal }),
    moviesApi.getAll({ trending: 1, limit: 12 }, { signal }),
    moviesApi.getAll({ sort: 'rating', limit: 12 }, { signal }),
    moviesApi.getAll({ sort: 'newest', limit: 12 }, { signal })
  ]);
}

export default function Home() {
  usePageTitle();
  const { data, loading, error, refetch } = useFetch(fetchHomeData, []);

  const featured = data?.[0]?.movie;
  const popular = data?.[1]?.movies;
  const trending = data?.[2]?.movies;
  const recommended = useMemo(() => {
    if (!data?.[3]?.movies) return [];
    // shuffle deterministically-ish for a "recommended for you" feel
    return [...data[3].movies].sort(() => 0.5 - Math.random());
  }, [data]);
  const recent = data?.[4]?.movies;

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorMessage message={error.message} onRetry={refetch} />;

  return (
    <div className="page page--home">
      <Hero movie={featured} />
      <div className="page__sections">
        <MovieCarousel title="Popular right now" subtitle="What everyone's watching on Clypse" movies={popular} />
        <MovieCarousel title="Trending" subtitle="Rising fast this week" movies={trending} />
        <MovieCarousel title="Recommended for you" subtitle="Picked based on top-rated films" movies={recommended} />
        <MovieCarousel title="Recently added" subtitle="Fresh to the catalog" movies={recent} />
      </div>
    </div>
  );
}
