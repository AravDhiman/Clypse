import MovieCard from './MovieCard.jsx';
import { usePreferences } from '../context/PreferencesContext.jsx';

export default function MovieGrid({ movies }) {
  const { density } = usePreferences();
  if (!movies || movies.length === 0) return null;

  return (
    <div className={`movie-grid ${density === 'compact' ? 'movie-grid--compact' : ''}`}>
      {movies.map((movie) => (
        <MovieCard key={movie.id} movie={movie} />
      ))}
    </div>
  );
}
