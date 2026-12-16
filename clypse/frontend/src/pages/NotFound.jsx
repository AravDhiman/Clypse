import { Link } from 'react-router-dom';
import { usePageTitle } from '../hooks/usePageTitle.js';

export default function NotFound() {
  usePageTitle('Page not found');
  return (
    <div className="page page--not-found">
      <div className="state-panel state-panel--empty">
        <div className="state-panel__icon" aria-hidden="true">404</div>
        <h3>This page isn't in the catalog</h3>
        <p>The page you're looking for doesn't exist.</p>
        <Link to="/" className="btn btn--primary">Back to Clypse</Link>
      </div>
    </div>
  );
}
