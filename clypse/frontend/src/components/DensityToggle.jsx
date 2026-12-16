import { usePreferences } from '../context/PreferencesContext.jsx';

const OPTIONS = [
  { value: 'comfortable', label: 'Comfortable' },
  { value: 'compact', label: 'Compact' }
];

// Reads and writes the shared preference, so Browse and Settings stay in sync
export default function DensityToggle() {
  const { density, setDensity } = usePreferences();

  return (
    <div className="genre-filter" role="radiogroup" aria-label="Grid density">
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={density === o.value}
          className={`chip ${density === o.value ? 'chip--active' : ''}`}
          onClick={() => setDensity(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
