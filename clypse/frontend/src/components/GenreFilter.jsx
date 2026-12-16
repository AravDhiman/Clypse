export default function GenreFilter({ genres, active, onChange }) {
  return (
    <div className="genre-filter" role="tablist" aria-label="Filter by genre">
      <button
        role="tab"
        aria-selected={!active}
        className={`chip ${!active ? 'chip--active' : ''}`}
        onClick={() => onChange('')}
      >
        All
      </button>
      {genres.map((g) => (
        <button
          key={g}
          role="tab"
          aria-selected={active === g}
          className={`chip ${active === g ? 'chip--active' : ''}`}
          onClick={() => onChange(g)}
        >
          {g}
        </button>
      ))}
    </div>
  );
}
