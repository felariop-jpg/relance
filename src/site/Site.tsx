import { useEffect } from 'react';
import type { SiteRoute } from '../nav';
import { Home } from './Home';
import { About, Guide, HowItWorks, Privacy } from './Pages';
import { SiteFooter, SiteHeader } from './parts';

/**
 * The public website: landing, How it works, Privacy, Guide, About. Same
 * address and storage as the app, always dark, no app header. Every button
 * into the app goes to #/overview, where a first-time visitor gets the welcome.
 */
export function Site({ route }: { route: SiteRoute }) {
  useEffect(() => {
    if (!window.location.hash.includes('section=')) window.scrollTo(0, 0);
  }, [route]);

  return (
    <div className="min-h-dvh bg-[#000] font-sans text-[#ededed]">
      {route !== 'home' && <SiteHeader active={route} />}
      <main key={route}>
        {route === 'home' && <Home />}
        {route === 'how' && <HowItWorks />}
        {route === 'privacy' && <Privacy />}
        {route === 'guide' && <Guide />}
        {route === 'about' && <About />}
      </main>
      <SiteFooter />
    </div>
  );
}
