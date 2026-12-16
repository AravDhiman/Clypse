import { Component } from 'react';
import { Link } from 'react-router-dom';

// Catches render errors in a page so one broken screen doesn't blank the whole app.
// MainLayout keys it by pathname, so navigating elsewhere resets it.
export default class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('[ErrorBoundary]', error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="state-panel state-panel--error">
        <h3>This page ran into a problem</h3>
        <p>Something unexpected happened while showing this page.</p>
        <Link to="/" className="btn btn--primary">Back to Clypse</Link>
      </div>
    );
  }
}
