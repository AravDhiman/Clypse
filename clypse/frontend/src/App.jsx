import { lazy } from 'react';
import { Routes, Route } from 'react-router-dom';
import MainLayout from './layouts/MainLayout.jsx';
import AccountLayout from './layouts/AccountLayout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';

// Code-splitting: each page is downloaded only when first visited
const Home = lazy(() => import('./pages/Home.jsx'));
const Browse = lazy(() => import('./pages/Browse.jsx'));
const Search = lazy(() => import('./pages/Search.jsx'));
const MovieDetails = lazy(() => import('./pages/MovieDetails.jsx'));
const Favorites = lazy(() => import('./pages/Favorites.jsx'));
const Watchlist = lazy(() => import('./pages/Watchlist.jsx'));
const Dashboard = lazy(() => import('./pages/account/Dashboard.jsx'));
const Settings = lazy(() => import('./pages/account/Settings.jsx'));
const Login = lazy(() => import('./pages/Login.jsx'));
const Register = lazy(() => import('./pages/Register.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));

export default function App() {
  return (
    <Routes>
      {/* Layout route: renders Navbar + Footer around every child page */}
      <Route element={<MainLayout />}>
        {/* Public pages */}
        <Route index element={<Home />} />
        <Route path="browse" element={<Browse />} />
        <Route path="search" element={<Search />} />
        <Route path="movie/:id" element={<MovieDetails />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />

        {/* Protected pages: ProtectedRoute redirects to /login when logged out */}
        <Route element={<ProtectedRoute />}>
          <Route path="favorites" element={<Favorites />} />
          <Route path="watchlist" element={<Watchlist />} />

          {/* Nested routes: AccountLayout renders the sidebar + an <Outlet /> */}
          <Route path="account" element={<AccountLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
