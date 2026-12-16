import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDebouncedValue } from '../hooks/useDebouncedValue.js';

export default function SearchBar({
  initialValue = '',
  onSearch,
  autoFocus = false,
  ariaLabel = 'Search movies',
  placeholder = 'Search movies, directors, genres…',
  debounceMs = 0
}) {
  const [value, setValue] = useState(initialValue);
  const navigate = useNavigate();
  const onSearchRef = useRef(onSearch);
  const skipNextDebouncedSearchRef = useRef(true);
  onSearchRef.current = onSearch;
  const debouncedValue = useDebouncedValue(value, debounceMs);

  useEffect(() => {
    setValue(initialValue);
    skipNextDebouncedSearchRef.current = true;
  }, [initialValue]);

  useEffect(() => {
    if (skipNextDebouncedSearchRef.current) {
      skipNextDebouncedSearchRef.current = false;
      return;
    }
    if (!debounceMs || !onSearchRef.current) return;
    const trimmed = debouncedValue.trim();
    if (trimmed !== String(initialValue || '').trim()) {
      onSearchRef.current(trimmed);
    }
  }, [debouncedValue, debounceMs, initialValue]);

  const submitValue = (next) => {
    const trimmed = next.trim();
    if (onSearch) onSearch(trimmed);
    else if (trimmed) navigate(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    submitValue(value);
  };

  const clear = () => {
    setValue('');
    if (onSearch) onSearch('');
  };

  return (
    <form className="search-bar" onSubmit={handleSubmit} role="search">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <path d="M21 21l-4.3-4.3" strokeLinecap="round" />
      </svg>
      <input
        type="text"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        aria-label={ariaLabel}
      />
      {value && (
        <button type="button" className="search-bar__clear" onClick={clear} aria-label="Clear search">
          ×
        </button>
      )}
    </form>
  );
}
