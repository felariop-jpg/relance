import type { Theme } from '../db/schema';

/**
 * Puts the colours on <html>. The app uses the saved theme; the website
 * (landing and its pages) is always dark, whatever the app is set to.
 */
export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  meta?.setAttribute('content', theme === 'dark' ? '#000000' : '#f7f7f6');
}

export function otherTheme(theme: Theme): Theme {
  return theme === 'dark' ? 'light' : 'dark';
}
