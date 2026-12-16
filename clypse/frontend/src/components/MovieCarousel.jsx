import { useRef } from 'react';
import MovieCard from './MovieCard.jsx';

export default function MovieCarousel({ title, subtitle, movies }) {
  const trackRef = useRef(null);

  if (!movies || movies.length === 0) return null;

  const scrollBy = (dir) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: 'smooth' });
  };

  return (
    <section className="carousel">
      <div className="carousel__header">
        <div>
          <h2 className="carousel__title">{title}</h2>
          {subtitle && <p className="carousel__subtitle">{subtitle}</p>}
        </div>
        <div className="carousel__controls">
          <button aria-label={`Scroll ${title} left`} onClick={() => scrollBy(-1)}>‹</button>
          <button aria-label={`Scroll ${title} right`} onClick={() => scrollBy(1)}>›</button>
        </div>
      </div>
      <div className="carousel__track" ref={trackRef}>
        {movies.map((movie) => (
          <div className="carousel__item" key={movie.id}>
            <MovieCard movie={movie} />
          </div>
        ))}
      </div>
    </section>
  );
}
