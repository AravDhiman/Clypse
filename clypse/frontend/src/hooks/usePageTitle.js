import { useEffect } from 'react';

// Sets the browser tab title for the current page (SPAs don't do this on their own)
export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} — Clypse` : 'Clypse — Discover your next favorite film';
  }, [title]);
}
