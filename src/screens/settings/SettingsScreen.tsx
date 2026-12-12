import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { href, routeParams, useHash } from '../../nav';
import { useSettings } from '../../db/settings';
import { AiSection, CostSection } from './AiSection';
import { BackupSection } from './BackupSection';
import { DangerSection } from './DangerSection';
import { LanguagesSection } from './LanguagesSection';
import { PrivacySection } from './PrivacySection';
import { VoiceSection } from './VoiceSection';
import { UseSection } from './UseSection';
import { YouSection } from './YouSection';
import { activeSection } from './activeSection';

/** The page order, grouped for the side menu. */
const GROUPS = [
  {
    id: 'ai',
    title: 'settings.groups.ai',
    sections: [
      ['ai', 'settings.ai.title'],
      ['privacy', 'settings.privacy.title'],
      ['cost', 'settings.cost.title'],
    ],
  },
  {
    id: 'emails',
    title: 'settings.groups.emails',
    sections: [
      ['use', 'settings.use.title'],
      ['you', 'settings.you.title'],
      ['languages', 'settings.languages.title'],
      ['voice', 'settings.voice.title'],
    ],
  },
  {
    id: 'data',
    title: 'settings.groups.data',
    sections: [
      ['backup', 'settings.backup.title'],
      ['danger', 'settings.danger.title'],
    ],
  },
] as const;

type SectionEntry = (typeof GROUPS)[number]['sections'][number];
const ALL_SECTIONS: SectionEntry[] = GROUPS.flatMap((g): SectionEntry[] => [...g.sections]);
const SECTION_IDS: string[] = ALL_SECTIONS.map(([id]) => id);

const pill = 'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium hover:underline focus-visible:outline-2 focus-visible:outline-accent-600';

export function SettingsScreen() {
  const { t } = useTranslation();
  const settings = useSettings();
  const hash = useHash();
  const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const [current, setCurrent] = useState<string | null>(SECTION_IDS[0]);

  // The side menu marks the section being read.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const sections = SECTION_IDS.flatMap((id) => {
          const el = document.getElementById(id);
          return el ? [{ id, top: el.getBoundingClientRect().top }] : [];
        });
        const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
        setCurrent(activeSection(sections, window.innerHeight * 0.3, atBottom));
      });
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      cancelAnimationFrame(frame);
    };
  }, []);

  // Links such as #/settings?section=you (from the Overview or the header badge) open at that section.
  useEffect(() => {
    const section = routeParams(hash).get('section');
    // Templates used to be a section here; old links and bookmarks go to their own tab.
    if (section === 'templates') {
      window.location.replace(href('templates'));
      return;
    }
    if (!section || !SECTION_IDS.includes(section)) return;
    const timer = setTimeout(() => jump(section), 50);
    return () => clearTimeout(timer);
  }, [hash]);

  const hasKey = settings.apiKey.trim() !== '';
  const hasName = settings.senderName.trim() !== '';
  const ok = 'border-stone-200 bg-white text-stone-800';
  const missing = 'border-amber-300 bg-amber-50 text-amber-900';

  return (
    <div className="mx-auto max-w-[63rem] space-y-5">
      <div className="space-y-3">
        <h1 className="screen-title">{t('settings.title')}</h1>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => jump('ai')} className={`${pill} ${hasKey ? ok : missing}`}>
            <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${hasKey ? 'bg-emerald-600' : 'bg-amber-500'}`} />
            {hasKey ? t('settings.status.keySet') : t('settings.status.keyMissing')}
          </button>
          <button type="button" onClick={() => jump('you')} className={`${pill} ${hasName ? ok : missing}`}>
            <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${hasName ? 'bg-emerald-600' : 'bg-amber-500'}`} />
            {hasName ? t('settings.status.nameSet', { name: settings.senderName.trim() }) : t('settings.status.nameMissing')}
          </button>
        </div>
      </div>

      {/* Narrow screens: one scroll with anchor links. */}
      <nav aria-label={t('settings.jump')} className="flex flex-wrap gap-x-4 gap-y-1 text-sm lg:hidden">
        {ALL_SECTIONS.map(([id, key]) => (
          <button key={id} type="button" onClick={() => jump(id)} className="text-stone-700 underline decoration-stone-400 underline-offset-4 hover:text-stone-900 hover:decoration-stone-700">
            {t(key)}
          </button>
        ))}
      </nav>

      <div className="lg:grid lg:grid-cols-[13rem_minmax(0,48rem)] lg:gap-8">
        {/* Wide screens: a grouped side menu that stays in view. */}
        <nav aria-label={t('settings.jump')} className="hidden lg:block">
          <div className="sticky top-4 space-y-4">
            {GROUPS.map((g) => (
              <div key={g.id}>
                <p className="px-2 text-xs font-semibold tracking-wide text-stone-600 uppercase">{t(g.title)}</p>
                <ul className="mt-1 space-y-0.5">
                  {g.sections.map(([id, key]) => (
                    <li key={id}>
                      <button
                        type="button"
                        onClick={() => jump(id)}
                        aria-current={current === id ? 'location' : undefined}
                        className="block w-full rounded-md border-l-2 border-transparent px-2 py-1.5 text-left text-sm text-stone-700 hover:bg-stone-100 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-accent-600 aria-[current]:border-stone-800 aria-[current]:bg-stone-200/70 aria-[current]:font-medium aria-[current]:text-stone-900"
                      >
                        {t(key)}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </nav>

        <div className="min-w-0 space-y-6">
          {/* No "AI" label here: the side menu already shows it right beside the first card. */}
          <GroupLabel className="lg:hidden">{t('settings.groups.ai')}</GroupLabel>
          <AiSection />
          <PrivacySection />
          <CostSection />
          <GroupLabel>{t('settings.groups.emails')}</GroupLabel>
          <UseSection />
          <YouSection />
          <LanguagesSection />
          <VoiceSection />
          <GroupLabel>{t('settings.groups.data')}</GroupLabel>
          <BackupSection />
          <DangerSection />
        </div>
      </div>
    </div>
  );
}

function GroupLabel({ children, className = '' }: { children: string; className?: string }) {
  return <p className={`pt-2 text-xs font-semibold tracking-wide text-stone-600 uppercase first:pt-0 ${className}`}>{children}</p>;
}
