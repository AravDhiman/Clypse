const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

function getToken() {
  return localStorage.getItem('clypse_token');
}

async function request(path, { method = 'GET', body, auth = false, signal } = {}) {
  const headers = { 'Content-Type': 'application/json' };

  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal
    });
  } catch (networkErr) {
    if (networkErr?.name === 'AbortError') throw networkErr;
    const err = new Error('Cannot reach the Clypse server. Is the backend running?');
    err.isNetworkError = true;
    throw err;
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    // no JSON body
  }

  if (!response.ok) {
    const message = data?.message || `Request failed with status ${response.status}.`;
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  return data;
}

// ---------------- Auth ----------------
export const authApi = {
  register: (payload) => request('/auth/register', { method: 'POST', body: payload }),
  login: (payload) => request('/auth/login', { method: 'POST', body: payload }),
  me: () => request('/auth/me', { auth: true }),
  updateProfile: (payload) => request('/auth/profile', { method: 'PUT', body: payload, auth: true }),
  changePassword: (payload) => request('/auth/password', { method: 'PUT', body: payload, auth: true })
};

// ---------------- Movies ----------------
export const moviesApi = {
  getAll: (params = {}, options = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/movies${qs ? `?${qs}` : ''}`, options);
  },
  getRandom: (params = {}, options = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/movies/random${qs ? `?${qs}` : ''}`, options);
  },
  getById: (id, options = {}) => request(`/movies/${id}`, options),
  search: (q, params = {}, options = {}) => {
    const qs = new URLSearchParams({ q, ...params }).toString();
    return request(`/movies/search?${qs}`, options);
  },
  getByGenre: (genre, options = {}) => request(`/movies/genre/${encodeURIComponent(genre)}`, options),
  getGenres: (options = {}) => request('/movies/genres', options)
};

// ---------------- Favorites ----------------
export const favoritesApi = {
  getAll: () => request('/favorites', { auth: true }),
  add: (movieId) => request(`/favorites/${movieId}`, { method: 'POST', auth: true }),
  remove: (movieId) => request(`/favorites/${movieId}`, { method: 'DELETE', auth: true }),
  check: (movieId) => request(`/favorites/check/${movieId}`, { auth: true })
};

// ---------------- Watchlist ----------------
export const watchlistApi = {
  getAll: () => request('/watchlist', { auth: true }),
  add: (movieId) => request(`/watchlist/${movieId}`, { method: 'POST', auth: true }),
  remove: (movieId) => request(`/watchlist/${movieId}`, { method: 'DELETE', auth: true }),
  check: (movieId) => request(`/watchlist/check/${movieId}`, { auth: true })
};

// ---------------- Reviews ----------------
export const reviewsApi = {
  // auth attaches a token when one exists so the API can return `mine`.
  // Logged-out visitors still get the public list.
  list: (movieId, params = {}, options = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/reviews/movie/${movieId}${qs ? `?${qs}` : ''}`, { ...options, auth: true });
  },
  listMine: (options = {}) => request('/reviews/mine', { ...options, auth: true }),
  create: (movieId, payload) => request(`/reviews/movie/${movieId}`, { method: 'POST', body: payload, auth: true }),
  update: (id, payload) => request(`/reviews/${id}`, { method: 'PUT', body: payload, auth: true }),
  remove: (id) => request(`/reviews/${id}`, { method: 'DELETE', auth: true })
};

export { getToken };
