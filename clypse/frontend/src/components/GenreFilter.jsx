export default function GenreFilter({ genres, active, onChange }) {
  const selectedGenres = Array.isArray(active) ? active : active ? [active] : [];

  const toggleGenre = (genre) => {
    onChange(
      selectedGenres.includes(genre)
        ? selectedGenres.filter((selected) => selected !== genre)
        : [...selectedGenres, genre]
    );
  };

  return (
    <div className="genre-filter" role="group" aria-label="Filter by genre">
      <button
        type="button"
        aria-pressed={selectedGenres.length === 0}
        className={`chip ${selectedGenres.length === 0 ? 'chip--active' : ''}`}
        onClick={() => onChange([])}
      >
        All
      </button>
      {genres.map((g) => (
        <button
          type="button"
          key={g}
          aria-pressed={selectedGenres.includes(g)}
          className={`chip ${selectedGenres.includes(g) ? 'chip--active' : ''}`}
          onClick={() => toggleGenre(g)}
        >
          {g}
        </button>
      ))}
      {selectedGenres.length > 0 && (
        <button
          type="button"
          className="genre-filter__clear"
          onClick={() => onChange([])}
        >
          Clear all
        </button>
      )}
    </div>
  );
}
