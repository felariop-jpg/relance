import { useLiveQuery } from 'dexie-react-hooks';
import { lazy, Suspense, useEffect, useLayoutEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { db } from './db/db';
import { UI_LANGUAGES } from './db/schema';
import { updateSettings, useSettings, useSettingsLoaded } from './db/settings';
import { FirstRun } from './screens/firstrun/FirstRun';
import { entryRoute, href, isSiteRoute, ROUTES, useRoute } from './nav';
import { Menu, menuItemClass } from './components/Menu';
import { CONTAINER } from './components/layout';
import { OverviewScreen } from './screens/overview/OverviewScreen';
import { ContactsScreen } from './screens/contacts/ContactsScreen';
import { DueNowScreen } from './screens/due/DueNowScreen';
import { ReviewScreen } from './screens/review/ReviewScreen';
import { TemplatesScreen } from './screens/templates/TemplatesScreen';
import { SettingsScreen } from './screens/settings/SettingsScreen';
import { Toaster } from './components/Toaster';
import { ClearSamplesChip, ClearSamplesStrip, useSampleLeftovers } from './components/ClearSamples';
import { DemoBanner } from './components/DemoBanner';
import { OtherTabsNotice } from './components/OtherTabsNotice';
import { ErrorBoundary } from './components/ErrorBoundary';
import { useNavCounts } from './useNavCounts';
import { Tour } from './tour/Tour';
import { startTour, useTour } from './tour/tourState';
import { LogoMark, MoonIcon, SunIcon } from './components/icons';
import { applyTheme, otherTheme } from './lib/theme';

// The website loads on its own, so the app stays as light as before for people who go straight in.
const Site = lazy(() => import('./site/Site').then((m) => ({ default: m.Site })));

/**
 * The orange line under the current tab slides to the new tab instead of
 * jumping. It is measured from the link itself, so it follows count badges,
 * the language and a wrapped row on phones.
 */
function useNavIndicator(key: string) {
  const navList = useRef<HTMLUListElement>(null);
  const navBar = useRef<HTMLSpanElement>(null);
  const placed = useRef(false);
  useLayoutEffect(() => {
    const list = navList.current;
    const bar = navBar.current;
    if (!list || !bar) {
      placed.current = false;
      return;
    }
    const motion = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
    const place = (animate: boolean) => {
      const link = list.querySelector<HTMLElement>('a[aria-current="page"]');
      if (!link) {
        bar.style.opacity = '0';
        return;
      }
      bar.style.transition = animate ? 'left 0.4s cubic-bezier(0.2, 0.7, 0.2, 1), width 0.4s cubic-bezier(0.2, 0.7, 0.2, 1), top 0.4s' : 'none';
      bar.style.left = `${link.offsetLeft}px`;
      bar.style.width = `${link.offsetWidth}px`;
      bar.style.top = `${link.offsetTop + link.offsetHeight - 2}px`;
      bar.style.opacity = '1';
    };
    place(placed.current && motion);
    placed.current = true;
    if (typeof ResizeObserver === 'undefined') return;
    let first = true; // a ResizeObserver reports once as soon as it starts
    const ro = new ResizeObserver(() => {
      if (first) {
        first = false;
        return;
      }
      place(false);
    });
    ro.observe(list);
    return () => ro.disconnect();
  }, [key]);
  return { navList, navBar };
}

export function App() {
  const { t, i18n } = useTranslation();
  const settings = useSettings();
  const route = useRoute();
  const loaded = useSettingsLoaded();
  const counts = useNavCounts();
  const tour = useTour();
  const contactCount = useLiveQuery(() => db.contacts.count(), []);
  const hasKey = settings.apiKey.trim() !== '';
  const leftovers = useSampleLeftovers();
  const onSite = isSiteRoute(route);
  const { navList, navBar } = useNavIndicator(`${route}|${i18n.language}|${ROUTES.map((r) => counts[r]).join(',')}|${onSite}`);

  // No route yet (a plain visit): anyone who uses Relance goes into the app, a first-time visitor sees the website.
  useEffect(() => {
    if (route === null && loaded && contactCount !== undefined) {
      window.location.replace(href(entryRoute(contactCount, settings.firstRunDone)));
    }
  }, [route, loaded, contactCount, settings.firstRunDone]);

  // The tour starts once by itself, right after the welcome is completed (in the app, never on the website).
  useEffect(() => {
    if (loaded && !onSite && settings.firstRunDone && settings.tourState === 'queued' && !tour.active) void startTour();
  }, [loaded, onSite, settings.firstRunDone, settings.tourState, tour.active]);

  useEffect(() => {
    if (!route) document.title = t('app.name');
    else if (isSiteRoute(route)) document.title = route === 'home' ? `${t('app.name')} · ${t('site.home.titleShort')}` : `${t(`site.nav.${route}`)} · ${t('app.name')}`;
    else document.title = `${t(`nav.${route}`)} · ${t('app.name')}`;
  }, [route, t, settings.uiLanguage]);

  useEffect(() => {
    void i18n.changeLanguage(settings.uiLanguage);
    document.documentElement.lang = settings.uiLanguage;
  }, [i18n, settings.uiLanguage]);

  // The website is always dark; the app follows the header's switch.
  useEffect(() => {
    if (loaded || onSite) applyTheme(onSite ? 'dark' : settings.theme);
  }, [loaded, onSite, settings.theme]);

  if (onSite) {
    return (
      <>
        <Suspense fallback={<div className="min-h-dvh bg-[#000]" />}>
          <Site route={route} />
        </Suspense>
        <Toaster />
      </>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-stone-200 bg-stone-50">
        <div className={`${CONTAINER} flex min-h-16 flex-wrap items-center gap-x-10 gap-y-2`}>
          <a
            href={href('home')}
            aria-label={t('header.home')}
            className="press flex items-center gap-2.5 py-3 text-stone-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600"
          >
            <LogoMark size={20} />
            <span className="font-display text-lg font-medium">{t('app.name')}</span>
          </a>
          <nav aria-label={t('nav.label')} className="order-last w-full self-stretch sm:order-none sm:w-auto">
            <ul ref={navList} className="relative grid h-full grid-cols-3 gap-x-3 sm:flex sm:flex-wrap sm:justify-start sm:gap-x-5 xl:gap-x-7">
              {ROUTES.map((r) => (
                <li key={r} className="flex">
                  <a
                    href={href(r)}
                    aria-current={route === r ? 'page' : undefined}
                    className="flex items-center gap-1.5 py-2 text-[13px] whitespace-nowrap sm:py-3 text-stone-600 transition-colors sm:gap-2 sm:text-sm outline-none hover:text-stone-900 focus-visible:ring-2 focus-visible:ring-accent-600 aria-[current=page]:text-stone-950"
                  >
                    {t(`nav.${r}`)}
                    {counts[r] > 0 && (
                      <span key={counts[r]} className="bump rounded-full bg-stone-200 px-1.5 py-px font-mono text-[11px] text-stone-900">
                        <span className="sr-only">{' '}</span>
                        {counts[r]}
                      </span>
                    )}
                  </a>
                </li>
              ))}
              <span
                ref={navBar}
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-0 h-0.5 w-0 bg-signal opacity-0"
              />
            </ul>
          </nav>
          <div className="ml-auto flex items-center gap-2 py-3">
            <ClearSamplesChip leftovers={leftovers} />
            <a
              href={href('settings', { section: 'ai' })}
              title={hasKey ? t('header.connectedHint') : t('header.demoHint')}
              className={`hidden items-center gap-1.5 rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium whitespace-nowrap text-stone-800 outline-none hover:bg-stone-200 focus-visible:ring-2 focus-visible:ring-accent-600 ${hasKey ? 'sm:inline-flex' : leftovers ? '' : '2xl:inline-flex'}`}
            >
              <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${hasKey ? 'bg-emerald-600' : 'bg-signal'}`} />
              {hasKey ? t('header.connected') : t('header.demo')}
            </a>
            <button
              type="button"
              onClick={() => void updateSettings({ theme: otherTheme(settings.theme) })}
              aria-label={settings.theme === 'dark' ? t('header.toLight') : t('header.toDark')}
              title={settings.theme === 'dark' ? t('header.toLight') : t('header.toDark')}
              className="press flex h-8 w-8 items-center justify-center border border-stone-300 text-base text-stone-700 hover:bg-stone-100 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600"
            >
              {settings.theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            </button>
            <div
              role="group"
              aria-label={t('header.uiLanguage')}
              className="flex border border-stone-300 p-0.5 font-mono text-xs"
            >
              {UI_LANGUAGES.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  lang={lang}
                  aria-pressed={settings.uiLanguage === lang}
                  onClick={() => void updateSettings({ uiLanguage: lang })}
                  title={t(`languages.${lang}`)}
                  className="px-2 py-1 text-stone-600 uppercase hover:text-stone-900 aria-pressed:bg-stone-900 aria-pressed:text-white"
                >
                  {lang}
                </button>
              ))}
            </div>
            <Menu
              button={<span aria-hidden="true">?</span>}
              buttonLabel={t('header.help')}
              buttonClassName="press flex h-8 w-8 items-center justify-center border border-stone-300 text-sm font-semibold text-stone-700 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600"
            >
              {(close) => (
                <ul>
                  <li>
                    <button
                      type="button"
                      className={menuItemClass}
                      onClick={() => {
                        close();
                        void startTour();
                      }}
                    >
                      {t('tour.nav')}
                    </button>
                  </li>
                  <li>
                    <a href={href('guide')} className={menuItemClass} onClick={close}>
                      {t('header.guide')}
                    </a>
                  </li>
                  <li>
                    <a href={href('privacy')} className={menuItemClass} onClick={close}>
                      {t('header.privacy')}
                    </a>
                  </li>
                  <li>
                    <a href={href('about')} className={menuItemClass} onClick={close}>
                      {t('header.about')}
                    </a>
                  </li>
                </ul>
              )}
            </Menu>
          </div>
        </div>
      </header>
      <ClearSamplesStrip leftovers={leftovers} />
      <DemoBanner />
      <OtherTabsNotice />

      <main className={`${CONTAINER} w-full flex-1 py-8`}>
        <ErrorBoundary resetKey={route ?? ''}>
          <div key={route ?? ''} className="enter">
            {route === 'overview' && <OverviewScreen />}
            {route === 'contacts' && <ContactsScreen />}
            {route === 'templates' && <TemplatesScreen />}
            {route === 'due' && <DueNowScreen />}
            {route === 'review' && <ReviewScreen />}
            {route === 'settings' && <SettingsScreen />}
          </div>
        </ErrorBoundary>
      </main>

      {loaded && route !== null && !settings.firstRunDone && <FirstRun />}
      <Tour />
      <Toaster />

      <footer className="border-t border-stone-200">
        <p className={`${CONTAINER} flex items-center gap-2 py-4 font-mono text-xs text-stone-600`}>
          <span aria-hidden="true" className="h-1.5 w-1.5 bg-stone-900" />
          {t('footer.local')}
        </p>
      </footer>
    </div>
  );
}
