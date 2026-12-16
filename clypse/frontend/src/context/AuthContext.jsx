import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../services/api';
import { useListsStore } from '../store/useListsStore.js';

/**
 * AuthContext holds LOW-FREQUENCY global state: who is logged in.
 * Favorites/Watchlist (high-frequency, widely read) live in the Zustand store.
 */
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);

  // Restore the session on first load
  useEffect(() => {
    const token = localStorage.getItem('clypse_token');
    if (!token) {
      setInitializing(false);
      return;
    }
    authApi
      .me()
      .then(({ user: me }) => {
        setUser(me);
        useListsStore.getState().fetchLists();
      })
      .catch(() => {
        localStorage.removeItem('clypse_token');
      })
      .finally(() => setInitializing(false));
  }, []);

  const startSession = useCallback(({ token, user: sessionUser }) => {
    localStorage.setItem('clypse_token', token);
    setUser(sessionUser);
    useListsStore.getState().fetchLists();
    return sessionUser;
  }, []);

  const login = useCallback(
    async (email, password) => startSession(await authApi.login({ email, password })),
    [startSession]
  );

  const register = useCallback(
    async (name, email, password) => startSession(await authApi.register({ name, email, password })),
    [startSession]
  );

  const logout = useCallback(() => {
    localStorage.removeItem('clypse_token');
    setUser(null);
    useListsStore.getState().reset();
  }, []);

  const updateProfile = useCallback(async (name) => {
    const { token, user: updated } = await authApi.updateProfile({ name });
    localStorage.setItem('clypse_token', token);
    setUser(updated);
    return updated;
  }, []);

  const value = useMemo(
    () => ({ user, isAuthenticated: !!user, initializing, login, register, logout, updateProfile }),
    [user, initializing, login, register, logout, updateProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
