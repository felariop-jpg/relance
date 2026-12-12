import { useSyncExternalStore } from 'react';

// Hash-based so a static host never 404s on refresh.
export const ROUTES = ['overview', 'contacts', 'templates', 'due', 'review', 'settings'] as const;
export type Route = (typeof ROUTES)[number];

/**
 * The website around the app: same address, same storage, so moving between the
 * two never touches anyone's contacts. Always dark; no app header.
 */
export const SITE_ROUTES = ['home', 'how', 'privacy', 'guide', 'about'] as const;
export type SiteRoute = (typeof SITE_ROUTES)[number];
export type AnyRoute = Route | SiteRoute;

export function isSiteRoute(route: AnyRoute | null): route is SiteRoute {
  return route !== null && (SITE_ROUTES as readonly string[]).includes(route);
}

/** The route in a hash like "#/contacts?notes=missing", or null when there is none (first visit). */
export function parseRoute(hash: string): AnyRoute | null {
  const path = hash.replace(/^#\/?/, '').split('?')[0].split('#')[0];
  if (!path) return null;
  if ((SITE_ROUTES as readonly string[]).includes(path)) return path as SiteRoute;
  return (ROUTES as readonly string[]).includes(path) ? (path as Route) : 'overview';
}

/**
 * Where a plain visit (no hash) goes. Anyone who already uses Relance goes
 * straight into the app, as before; a first-time visitor sees the website.
 */
export function entryRoute(contactCount: number, firstRunDone: boolean): AnyRoute {
  if (contactCount > 0 || firstRunDone) return landingRoute(contactCount);
  return 'home';
}

/** Query parameters after the route, e.g. #/contacts?notes=missing&type=client. */
export function routeParams(hash = window.location.hash): URLSearchParams {
  const query = hash.split('?')[1] ?? '';
  return new URLSearchParams(query);
}

/** Where the app opens without a route: Overview once there are contacts, else Contacts to add some. */
export function landingRoute(contactCount: number): Route {
  return contactCount > 0 ? 'overview' : 'contacts';
}

function subscribe(callback: () => void): () => void {
  window.addEventListener('hashchange', callback);
  return () => window.removeEventListener('hashchange', callback);
}

/** The current route; null until a landing route is chosen. */
export function useRoute(): AnyRoute | null {
  return useSyncExternalStore(subscribe, () => parseRoute(window.location.hash), () => null);
}

/** The raw hash, for screens that read routeParams. */
export function useHash(): string {
  return useSyncExternalStore(subscribe, () => window.location.hash, () => '');
}

export function href(route: AnyRoute, params?: Record<string, string>): string {
  const query = params ? new URLSearchParams(params).toString() : '';
  return `#/${route}${query ? `?${query}` : ''}`;
}
