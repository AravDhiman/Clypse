import { useListsStore } from '../store/useListsStore.js';
import { favoritesApi, watchlistApi } from '../services/api.js';

jest.mock('../services/api.js', () => ({
  favoritesApi: {
    getAll: jest.fn(),
    add: jest.fn(),
    remove: jest.fn()
  },
  watchlistApi: {
    getAll: jest.fn(),
    add: jest.fn(),
    remove: jest.fn()
  }
}));

const sampleMovie = { id: 7, title: 'Blade Runner 2049', rating: 8.5, genre: 'Sci-Fi', runtime: 164 };

describe('useListsStore', () => {
  beforeEach(() => {
    useListsStore.getState().reset();
    jest.clearAllMocks();
  });

  test('fetchLists populates favorites and watchlist on success', async () => {
    favoritesApi.getAll.mockResolvedValue({ favorites: [sampleMovie] });
    watchlistApi.getAll.mockResolvedValue({ watchlist: [] });

    await useListsStore.getState().fetchLists();

    const state = useListsStore.getState();
    expect(state.status).toBe('succeeded');
    expect(state.favorites).toHaveLength(1);
    expect(state.favoriteIds.has(7)).toBe(true);
    expect(state.error).toBeNull();
  });

  test('fetchLists records error state when API fails', async () => {
    favoritesApi.getAll.mockRejectedValue(new Error('Server offline'));
    watchlistApi.getAll.mockResolvedValue({ watchlist: [] });

    await useListsStore.getState().fetchLists();

    const state = useListsStore.getState();
    expect(state.status).toBe('failed');
    expect(state.error).toBe('Server offline');
  });

  test('toggleFavorite updates optimistically and rolls back when API rejects', async () => {
    favoritesApi.add.mockRejectedValue(new Error('Network failed'));

    await expect(useListsStore.getState().toggleFavorite(sampleMovie)).rejects.toThrow('Network failed');

    const state = useListsStore.getState();
    expect(state.favoriteIds.has(7)).toBe(false);
    expect(state.favorites).toHaveLength(0);
  });

  test('toggleFavorite persists addition when API resolves', async () => {
    favoritesApi.add.mockResolvedValue({ success: true });

    const added = await useListsStore.getState().toggleFavorite(sampleMovie);

    expect(added).toBe(true);
    expect(useListsStore.getState().favoriteIds.has(7)).toBe(true);
    expect(favoritesApi.add).toHaveBeenCalledWith(7);
  });
});
