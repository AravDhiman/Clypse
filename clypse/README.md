# CLYPSE

A cinematic movie discovery platform. Browse, search, and track films with a dark, premium interface backed by a real Express + MySQL API.

**Stack:** React (Vite) · Node.js/Express · MySQL · JWT auth

---

## 1. Project structure

```
clypse/
├── backend/
│   ├── config/db.js               # MySQL connection pool
│   ├── controllers/               # auth, movies, reviews, favorites, watchlist
│   ├── middleware/                # JWT auth guard, central error handler
│   ├── routes/                    # REST route definitions
│   ├── database/runSeed.js        # optional: apply schema+seed via Node
│   ├── server.js                  # app entry point
│   ├── package.json
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── components/            # Navbar, MovieCard, MovieListPage, ...
│   │   │   └── forms/             # TextField, FormError (reusable inputs)
│   │   ├── layouts/               # MainLayout, AccountLayout (nested routing)
│   │   ├── pages/                 # Home, Browse, Search, MovieDetails, ...
│   │   │   └── account/           # Dashboard, Settings
│   │   ├── context/               # AuthContext, ToastContext
│   │   ├── store/useListsStore.js # Zustand store (favorites + watchlist)
│   │   ├── hooks/                 # useFetch, useForm
│   │   ├── utils/validators.js    # composable validation rules
│   │   ├── services/api.js        # fetch wrapper for the backend API
│   │   ├── styles/index.css       # global cinematic theme
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── .env.example
│
├── database/
│   ├── schema.sql                 # tables, indexes, constraints
│   └── seed.sql                   # 40 movies across 15 genres
│
├── package.json                   # optional root scripts (concurrently)
└── .env.example
```

---

## 2. Prerequisites

- Node.js 18+
- npm 9+
- A running MySQL 8 server (local install, Docker, or a managed instance)

---

## 3. Setup

### 3.1 Install dependencies

```bash
cd clypse
npm run install:all
# — or manually —
cd backend && npm install
cd ../frontend && npm install
```

### 3.2 Create the database

Log into MySQL and either let the schema script create the database for you, or create it yourself first:

```bash
mysql -u root -p
```

```sql
CREATE DATABASE clypse;
EXIT;
```

### 3.3 Import the schema

```bash
mysql -u root -p < database/schema.sql
```

This creates the `clypse` database (if it doesn't already exist) along with the `users`, `movies`, `favorites`, and `watchlist` tables, their foreign keys, unique constraints (no duplicate favorites/watchlist entries per user), and a fulltext index for search.

### 3.4 Seed the database

```bash
mysql -u root -p clypse < database/seed.sql
```

Or, equivalently, from the backend folder once your `.env` is configured:

```bash
cd backend
npm run seed
```

This loads 40 movies spanning Action, Adventure, Animation, Comedy, Crime, Drama, Fantasy, Horror, Mystery, Romance, Sci-Fi, Sports, Superhero, Thriller, and Western. The seed command is safe to rerun: it skips an existing full-text index and leaves movie data untouched when the movies table already contains records.

To add the separate catalog expansion of 120 original demonstration movies to an existing database, run this from `backend/`:

```bash
npm run seed:additional
```

This insert-only seed assigns new auto-increment IDs, uses the existing poster placeholder format, and skips titles already present. It is safe to rerun and does not update or delete existing movie rows. Configure `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` in `backend/.env` first.

Seed fictional demonstration reviews for the existing movie catalog from `backend/`:

```bash
npm run seed:reviews
```

This creates reserved `.invalid` demo accounts and inserts varied, title/genre-specific reviews without changing existing users or reviews. It is safe to rerun; the movie detail page identifies demonstration content, and seeded review dates are refreshed within each movie's release-to-current-date range. Each movie receives a stable selection of 0–12 reviews.

### 3.5 Configure environment variables

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Edit `backend/.env` with your MySQL credentials and a JWT secret:

```
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=clypse
JWT_SECRET=replace_this_with_a_long_random_secret
```

Set the frontend API URL (the default already matches the backend's default port):

```
VITE_API_URL=http://localhost:5000/api
```

StreamScout presents clearly labelled shortcuts to popular streaming services.
These open the providers' official homepages in a new tab; Clypse does not
verify that a particular movie is available on any provider.

### 3.6 Start the backend

```bash
cd backend
npm run dev      # nodemon, auto-restarts on changes
# or: npm start
```

You should see:

```
🎬  Clypse API listening on http://localhost:5000
[db] Connected to MySQL database "clypse"
```

### 3.7 Start the frontend

In a second terminal:

```bash
cd frontend
npm run dev
```

Visit **http://localhost:5173**.

(Optional) From the project root, `npm run dev` starts both together via `concurrently`, once `npm run install:all` has been run at the root too.

---

## 4. API reference

| Method | Route | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | — | Create an account |
| POST | `/api/auth/login` | — | Log in, returns a JWT |
| GET | `/api/auth/me` | ✅ | Current user profile |
| PUT | `/api/auth/profile` | ✅ | Update display name |
| PUT | `/api/auth/password` | ✅ | Change password (verifies current one) |
| GET | `/api/movies` | — | List movies (`q`, `genre`, `sort`, `order`, `page`, `limit`, `trending`, `featured`) |
| GET | `/api/movies/random` | — | Get one random movie (`excludeId` optionally avoids the prior homepage feature) |
| GET | `/api/movies/search?q=` | — | Full-text search |
| GET | `/api/movies/genres` | — | Distinct genre list |
| GET | `/api/movies/genre/:genre` | — | Movies in a genre |
| GET | `/api/movies/:id` | — | Movie details + related titles |
| GET | `/api/reviews/mine` | ✅ | Current user's posted reviews across all films |
| GET | `/api/reviews/movie/:movieId` | optional | Paginated movie reviews, summary stats, and caller's own review |
| POST | `/api/reviews/movie/:movieId` | ✅ | Publish a review (rating 1–10 + body) |
| PUT | `/api/reviews/:id` | ✅ | Update your own review |
| DELETE | `/api/reviews/:id` | ✅ | Delete your own review |
| GET | `/api/favorites` | ✅ | Current user's favorites |
| POST | `/api/favorites/:movieId` | ✅ | Add to favorites |
| DELETE | `/api/favorites/:movieId` | ✅ | Remove from favorites |
| GET | `/api/favorites/check/:movieId` | ✅ | Is this movie favorited? |
| GET | `/api/watchlist` | ✅ | Current user's watchlist |
| POST | `/api/watchlist/:movieId` | ✅ | Add to watchlist |
| DELETE | `/api/watchlist/:movieId` | ✅ | Remove from watchlist |
| GET | `/api/watchlist/check/:movieId` | ✅ | Is this movie on the watchlist? |

Authenticated routes expect `Authorization: Bearer <token>`.

---

## 5. Concepts used in the project

| Topic | Where it lives | How it's used |
|---|---|---|
| **Multi-page SPA & layout** | `App.jsx`, `layouts/MainLayout.jsx` | One layout route wraps every page with the Navbar/Footer; `<Outlet />` swaps the page. Pages are lazy-loaded with `React.lazy` + `Suspense`. |
| **Nested & protected routes** | `layouts/AccountLayout.jsx`, `ProtectedRoute.jsx` | `/account` (Dashboard) and `/account/settings` render inside a sidebar layout. `ProtectedRoute` is a layout route that redirects logged-out users to `/login`. |
| **Context API** | `context/AuthContext.jsx`, `ToastContext.jsx`, `PreferencesContext.jsx` | Low-frequency global state: the logged-in user, toast notifications, and saved UI preferences (grid density, persisted in localStorage). Providers are composed in `main.jsx`; each has a guarded custom hook (`useAuth`, `useToast`, `usePreferences`). |
| **Page structure helpers** | `Breadcrumbs.jsx`, `usePageTitle.js`, `ErrorBoundary.jsx` | Breadcrumbs on movie and account pages, a per-page browser tab title, and an error boundary (reset per route) so a crashing page doesn't blank the app. |
| **Global vs local state** | whole app | Global: auth, lists. Local (`useState`): password show/hide, mobile menu, "clear all" modal, carousel scroll. |
| **Zustand** | `store/useListsStore.js` | High-frequency global state (favorites/watchlist). Selectors let each heart button subscribe to a single boolean. |
| **Async state & loading/error handling** | store `status`/`error`, `useFetch`, `MovieListPage` | `idle → loading → succeeded/failed` drives spinner, error + retry, and empty states. Toggles are optimistic with rollback on failure. |
| **Browse filters & sorting** | `pages/Browse.jsx`, `components/GenreFilter.jsx`, `components/SortSelect.jsx` | Genre chips support OR-based multi-select and Clear all; the total comes from the full filtered result set, and the keyboard-accessible sort menu preserves active filters. |
| **Mini project: dashboard** | `pages/account/Dashboard.jsx` | Stat cards, genre bar chart and carousels, all derived from the store with `useMemo`. |
| **Form validation** | `utils/validators.js`, `utils/reviewForm.js`, `hooks/useForm.js` | Rules compose into a schema (`required`, `minLength`, `inRange`, `matches`, `differsFrom`). Errors derive from current values and appear on blur/submit. |
| **Reusable inputs & tabs** | `components/forms/TextField.jsx`, `components/Tabs.jsx` | Accessible `input`/`textarea` wrapper and keyboard-navigable `Tabs` (`Cast & Details`, `Reviews`, `StreamScout`) on MovieDetails. |
| **Debounced search & infinite scroll** | `hooks/useDebouncedValue.js`, `pages/Search.jsx`, `pages/Browse.jsx` | Debounced live search with stale-request cancellation + retry; `IntersectionObserver` infinite scroll alongside a "Load more" fallback. |
| **CRUD workflow & streaming shortcuts** | `components/MovieReviews.jsx`, `components/StreamScout.jsx` | Full Create/Read/Update/Delete movie reviews (with delete confirmation modal), paginated review loading with cancellation and retry, and labeled shortcuts to official streaming-platform homepages. |
| **Performance** | `App.jsx`, `MovieCard.jsx`, `vite.config.js` | Route-level `React.lazy` + `Suspense`, `React.memo` on `MovieCard`, `AbortController` cleanup, and Vite vendor chunk splitting. |
| **Automated testing** | `frontend/src/__tests__/` | Jest + React Testing Library unit, UI, and integration tests covering validators, hooks, Zustand store, Dashboard, Reviews CRUD, Search/Browse, and Auth forms. |

---

## 6. Automated tests (Jest + React Testing Library)

From `clypse/frontend` (or `clypse/`):

```bash
cd frontend
npm test
```

Tests cover:
- **Unit tests**: `validators.test.js`, `useDebouncedValue.test.js`, `useListsStore.test.js` (optimistic updates + rollback).
- **UI component tests**: `Tabs.test.jsx`, `TextField.test.jsx`, `LoginAndNavbar.test.jsx`, `StreamScout.test.jsx`.
- **Integration tests**: `Dashboard.test.jsx`, `MovieReviews.test.jsx` (CRUD, modal, and paginated-load retry), `SearchAndBrowse.test.jsx`.

---

## 7. Production build & deployment (Vercel / Netlify)

### Build locally

```bash
cd frontend
npm run build      # outputs optimized bundle to frontend/dist/
npm run preview    # locally preview the production build
```

### Deploy Frontend to Vercel

1. Import the GitHub repository in Vercel and set **Root Directory** to `clypse/frontend`.
2. Framework preset: **Vite** (`npm run build`, output directory `dist`).
3. Add environment variable:
   - `VITE_API_URL=https://your-backend-domain.com/api`
4. `frontend/vercel.json` is already configured with SPA rewrites (`/* -> /index.html`) so direct visits or refreshes on `/browse`, `/movie/:id`, or `/account` work without 404s.

### Deploy Frontend to Netlify

1. Connect the repository in Netlify with **Base directory** `clypse/frontend` (uses `frontend/netlify.toml` automatically: `npm run build`, publish `dist`, SPA redirect `/* -> /index.html 200`).
2. Add environment variable `VITE_API_URL=https://your-backend-domain.com/api` in Netlify Site Settings.

### Deploy Backend (Render / Railway / Fly.io + Managed MySQL)

1. Point the service at `clypse/backend` (`npm start`).
2. Set `PORT`, `CLIENT_URL` (your deployed Vercel/Netlify URL), `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, and `JWT_SECRET`.
3. Import `database/schema.sql` and `database/seed.sql` (or run `npm run seed`) against your hosted MySQL database.

---

## 8. Manual verification checklist

- [ ] `npm run dev` in `backend/` starts without errors and logs a successful MySQL connection
- [ ] `npm run dev` in `frontend/` compiles and opens at `localhost:5173`
- [ ] Home page loads a featured hero movie plus four carousels (Popular, Trending, Recommended, Recently added)
- [ ] Register a new account → redirected in, name appears in the navbar
- [ ] Log out, then log back in with the same credentials
- [ ] Browse page: genre and search filters update the all-results count, sort dropdown changes order, and "Load more" paginates
- [ ] Search page: typing a title/director/actor returns matching results; a nonsense query shows the empty state
- [ ] Click a movie card → details page shows backdrop, poster, genres, runtime, director, cast, and related titles
- [ ] Click the heart icon on a card or details page → toast confirms, and it appears on `/favorites`
- [ ] Click the "+" icon → toast confirms, and it appears on `/watchlist`
- [ ] Remove a movie from Favorites/Watchlist → it disappears immediately, no refresh needed
- [ ] Refresh the page while logged in → favorites and watchlist are still there (persisted in MySQL)
- [ ] Log out, then try to visit `/favorites` or `/watchlist` directly → redirected to `/login`
- [ ] Resize the browser to mobile width → navbar collapses to a hamburger menu, grids reflow to fewer columns
- [ ] Log in → avatar menu shows Dashboard / Settings; `/account` shows stats that match your lists
- [ ] Settings: submit an empty/short name to see inline errors; save a valid name and see it update in the sidebar
- [ ] Settings: wrong current password shows a server error; mismatched confirmation shows an inline error
- [ ] Favorites page → "Clear all" asks for confirmation before removing anything
- [ ] Browse: switch Comfortable/Compact; refresh and confirm it persists; the same setting appears in Settings
- [ ] Open a movie: breadcrumbs show Home / Browse / title, and the tab title is the movie name
- [ ] Stop the backend and reload the frontend → a friendly error state appears instead of a crash

---

## 7. Notes

- Passwords are hashed with bcrypt before storage; the API never returns a password field.
- All SQL queries use parameterized statements (`?` placeholders) — no string-concatenated SQL.
- Poster/backdrop images are served from a stable placeholder image service so the catalog never shows broken artwork; swap `poster_url`/`backdrop_url` in `database/seed.sql` for real images (e.g. from TMDB) if you have an API key — see `backend/.env.example` for where to wire one in.
