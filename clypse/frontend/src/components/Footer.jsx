import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer__inner">
        <div className="footer__brand">
          <span className="navbar__mark" aria-hidden="true">▶</span>
          Clypse
          <p>Your next favorite film, found faster.</p>
        </div>
        <div className="footer__links">
          <div>
            <h4>Explore</h4>
            <Link to="/browse">Browse</Link>
            <Link to="/search">Search</Link>
            <Link to="/favorites">Favorites</Link>
            <Link to="/watchlist">Watchlist</Link>
          </div>
          <div>
            <h4>Genres</h4>
            <Link to="/browse?genre=Action">Action</Link>
            <Link to="/browse?genre=Drama">Drama</Link>
            <Link to="/browse?genre=Sci-Fi">Sci-Fi</Link>
            <Link to="/browse?genre=Horror">Horror</Link>
          </div>
        </div>
      </div>
      <div className="footer__bottom">
        <p>© {new Date().getFullYear()} Clypse. Built for film lovers.</p>
      </div>
    </footer>
  );
}
