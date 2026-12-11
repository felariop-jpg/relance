import { useEffect, useRef } from 'react';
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

  // Sections (.reveal) and lists (.stagger) come in as they scroll into view.
  // The hidden starting state only applies once this has run (.js-reveal), so
  // nothing stays invisible if scripts or observers aren't there.
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add('shown');
          io.unobserve(e.target);
        }
      },
      { rootMargin: '0px 0px -12% 0px' },
    );
    el.querySelectorAll('.reveal, .stagger').forEach((n) => io.observe(n));
    el.classList.add('js-reveal');
    return () => io.disconnect();
  }, [route]);

  return (
    <div ref={root} className="site-zoom min-h-[calc(100dvh/var(--site-z))] bg-[#000] font-sans text-[#ededed]">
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
