import { create } from 'zustand';
import { favoritesApi, watchlistApi } from '../services/api';

/**
 * Global store for the user's Favorites and Watchlist.
 *
 * Why Zustand here (and Context elsewhere)?
 *  - These lists change often and are read by many components at once
 *    (every MovieCard button, the Dashboard, the list pages).
 *  - Zustand selectors let a component subscribe to just the slice it needs,
 *    so toggling one heart does not re-render every card on screen.
 *  - AuthContext / ToastContext hold low-frequency state and stay in Context.
 *
 * Async state follows the common  idle → loading → succeeded | failed  lifecycle.
 */

const emptyState = () => ({
  favorites: [],
  watchlist: [],
  favoriteIds: new Set(),
  watchlistIds: new Set(),
  status: 'idle', // 'idle' | 'loading' | 'succeeded' | 'failed'
  error: null
});

// Pure helper: returns the state patch for adding/removing a movie in one list
function applyToggle(state, listKey, idsKey, movie, shouldAdd) {
  const ids = new Set(state[idsKey]);
  let list = state[listKey];

  if (shouldAdd) {
    ids.add(movie.id);
    if (!list.some((m) => m.id === movie.id)) list = [movie, ...list];
  } else {
    ids.delete(movie.id);
    list = list.filter((m) => m.id !== movie.id);
  }
  return { [listKey]: list, [idsKey]: ids };
}

// Optimistic toggle: update the UI instantly, call the API, roll back on failure
const createToggle = (set, get, listKey, idsKey, api) => async (movie) => {
  const wasInList = get()[idsKey].has(movie.id);
  set((s) => applyToggle(s, listKey, idsKey, movie, !wasInList));

  try {
    if (wasInList) await api.remove(movie.id);
    else await api.add(movie.id);
    return !wasInList;
  } catch (err) {
    set((s) => applyToggle(s, listKey, idsKey, movie, wasInList));
    throw err;
  }
};

// Clears an entire list; re-syncs from the server if any removal fails
const createClear = (set, get, listKey, idsKey, api) => async () => {
  const snapshot = get()[listKey];
  set({ [listKey]: [], [idsKey]: new Set() });

  const results = await Promise.allSettled(snapshot.map((m) => api.remove(m.id)));
  if (results.some((r) => r.status === 'rejected')) {
    await get().fetchLists();
    throw new Error('Some titles could not be removed. Please try again.');
  }
};

export const useListsStore = create((set, get) => ({
  ...emptyState(),

  fetchLists: async () => {
    set({ status: 'loading', error: null });
    try {
      const [favRes, watchRes] = await Promise.all([favoritesApi.getAll(), watchlistApi.getAll()]);
      set({
        favorites: favRes.favorites,
        watchlist: watchRes.watchlist,
        favoriteIds: new Set(favRes.favorites.map((m) => m.id)),
        watchlistIds: new Set(watchRes.watchlist.map((m) => m.id)),
        status: 'succeeded',
        error: null
      });
    } catch (err) {
      set({ status: 'failed', error: err.message });
    }
  },

  toggleFavorite: createToggle(set, get, 'favorites', 'favoriteIds', favoritesApi),
  toggleWatchlist: createToggle(set, get, 'watchlist', 'watchlistIds', watchlistApi),
  clearFavorites: createClear(set, get, 'favorites', 'favoriteIds', favoritesApi),
  clearWatchlist: createClear(set, get, 'watchlist', 'watchlistIds', watchlistApi),

  reset: () => set(emptyState())
}));
