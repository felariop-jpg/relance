import { useEffect, useState } from 'react';

/**
 * Whether a CSS media query matches, kept up to date. Used where only one of
 * two labels may exist in the page (screen readers would read a label that is
 * merely hidden with CSS in some setups). Without matchMedia (tests), `fallback`.
 */
export function useMediaQuery(query: string, fallback = true): boolean {
  const supported = typeof window !== 'undefined' && typeof window.matchMedia === 'function';
  const [matches, setMatches] = useState(() => (supported ? window.matchMedia(query).matches : fallback));
  useEffect(() => {
    if (!supported) return;
    const list = window.matchMedia(query);
    const update = () => setMatches(list.matches);
    update();
    list.addEventListener('change', update);
    return () => list.removeEventListener('change', update);
  }, [query, supported]);
  return matches;
}
