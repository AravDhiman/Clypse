import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/**
 * PreferencesContext: persisted, app-wide UI preferences.
 * Currently one setting — grid density — read by MovieGrid and edited from
 * the Browse page and Settings. Values survive a refresh via localStorage.
 */
const STORAGE_KEY = 'clypse_preferences';
const DEFAULTS = { density: 'comfortable' }; // 'comfortable' | 'compact'

const PreferencesContext = createContext(null);

function loadPreferences() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return { ...DEFAULTS, ...saved };
  } catch {
    return DEFAULTS;
  }
}

export function PreferencesProvider({ children }) {
  const [preferences, setPreferences] = useState(loadPreferences);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
  }, [preferences]);

  const setDensity = useCallback((density) => {
    setPreferences((prev) => ({ ...prev, density }));
  }, []);

  const value = useMemo(() => ({ density: preferences.density, setDensity }), [preferences.density, setDensity]);

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences must be used within a PreferencesProvider');
  return ctx;
}
