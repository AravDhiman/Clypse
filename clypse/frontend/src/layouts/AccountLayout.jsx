import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Breadcrumbs from '../components/Breadcrumbs.jsx';

const accountLinks = [
  { to: '/account', label: 'Dashboard', end: true },
  { to: '/account/settings', label: 'Settings' },
  { to: '/favorites', label: 'Favorites' },
  { to: '/watchlist', label: 'Watchlist' }
];

// Nested layout: a sidebar of account links plus an <Outlet /> for the
// active sub-page (Dashboard or Settings).
export default function AccountLayout() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const current = pathname.endsWith('/settings') ? 'Settings' : 'Dashboard';

  return (
    <div className="account">
      <aside className="account__sidebar">
        <div className="account__identity">
          <span className="account__avatar" aria-hidden="true">{user?.name?.[0]?.toUpperCase()}</span>
          <div>
            <p className="account__name">{user?.name}</p>
            <p className="account__email">{user?.email}</p>
          </div>
        </div>
        <nav className="account__nav" aria-label="Account">
          {accountLinks.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) => `account__link ${isActive ? 'account__link--active' : ''}`}
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <section className="account__content">
        <Breadcrumbs
          items={[
            { label: 'Home', to: '/' },
            { label: 'Account', to: '/account' },
            { label: current }
          ]}
        />
        <Outlet />
      </section>
    </div>
  );
}
