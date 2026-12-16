import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import SearchBar from './SearchBar.jsx';

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/browse', label: 'Browse' },
  { to: '/favorites', label: 'Favorites' },
  { to: '/watchlist', label: 'Watchlist' }
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const profileRef = useRef(null);
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setDropdownOpen(false);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!dropdownOpen) return undefined;
    const onPointerDown = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setDropdownOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [dropdownOpen]);

  const handleLogout = () => {
    logout();
    setDropdownOpen(false);
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header className={`navbar ${scrolled ? 'navbar--scrolled' : ''}`}>
      <div className="navbar__inner">
        <NavLink to="/" className="navbar__brand">
          <span className="navbar__mark" aria-hidden="true">▶</span>
          Clypse
        </NavLink>

        <nav className="navbar__links" aria-label="Primary">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => `navbar__link ${isActive ? 'navbar__link--active' : ''}`}>
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="navbar__search">
          <SearchBar />
        </div>

        <div className="navbar__account">
          {isAuthenticated ? (
            <div className="navbar__profile" ref={profileRef}>
              <button
                type="button"
                className="navbar__avatar"
                onClick={() => setDropdownOpen((v) => !v)}
                aria-haspopup="menu"
                aria-expanded={dropdownOpen}
                aria-label="Account menu"
              >
                {user?.name?.[0]?.toUpperCase() || 'U'}
              </button>
              {dropdownOpen && (
                <div className="navbar__dropdown" role="menu">
                  <p className="navbar__dropdown-name">{user?.name}</p>
                  <p className="navbar__dropdown-email">{user?.email}</p>
                  <Link to="/account" role="menuitem" onClick={() => setDropdownOpen(false)}>Dashboard</Link>
                  <Link to="/account/settings" role="menuitem" onClick={() => setDropdownOpen(false)}>Settings</Link>
                  <button type="button" className="btn btn--ghost btn--sm" onClick={handleLogout}>Log out</button>
                </div>
              )}
            </div>
          ) : (
            <NavLink to="/login" className="btn btn--outline btn--sm">Log in</NavLink>
          )}
        </div>

        <button
          type="button"
          className="navbar__burger"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle menu"
          aria-expanded={mobileOpen}
        >
          <span /><span /><span />
        </button>
      </div>

      {mobileOpen && (
        <div className="navbar__mobile">
          <SearchBar />
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} onClick={() => setMobileOpen(false)} className="navbar__mobile-link">
              {l.label}
            </NavLink>
          ))}
          {isAuthenticated ? (
            <>
              <NavLink to="/account" end onClick={() => setMobileOpen(false)} className="navbar__mobile-link">Dashboard</NavLink>
              <NavLink to="/account/settings" onClick={() => setMobileOpen(false)} className="navbar__mobile-link">Settings</NavLink>
              <button type="button" className="btn btn--outline" onClick={handleLogout}>Log out</button>
            </>
          ) : (
            <NavLink to="/login" className="btn btn--primary" onClick={() => setMobileOpen(false)}>Log in</NavLink>
          )}
        </div>
      )}
    </header>
  );
}
