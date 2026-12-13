import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { db } from '../db/db';
import { updateSettings, useSettings } from '../db/settings';
import { showToast } from '../lib/toast';
import { href } from '../nav';
import { clearTourLeftovers, tourLeftovers, useTour } from '../tour/tourState';
import { CloseIcon } from './icons';
import { CONTAINER } from './layout';

/**
 * While made-up sample contacts (or the tour's example drafts) are in Relance,
 * a way to clear them stays in view: a chip at the top right of the header, and
 * on phones a strip under it. Nobody keeps sample contacts for real, so unlike
 * the Contacts banner it can't be dismissed. It hides during the tour, which
 * walks through the samples.
 */
export type SampleLeftovers = NonNullable<ReturnType<typeof useSampleLeftovers>>;

export function useSampleLeftovers() {
  const settings = useSettings();
  const tour = useTour();
  const counts = useLiveQuery(async () => {
    const [contacts, drafts] = await Promise.all([db.contacts.toArray(), db.drafts.toArray()]);
    const { samples, examples } = tourLeftovers(contacts, drafts, settings.tourExampleIds);
    return { samples: samples.length, examples: examples.length };
  }, [settings.tourExampleIds]);
  const [busy, setBusy] = useState(false);
  const { t } = useTranslation();
  if (!counts || tour.active || (counts.samples === 0 && counts.examples === 0)) return null;

  async function clear() {
    setBusy(true);
    try {
      const undo = await clearTourLeftovers(settings.tourExampleIds);
      await updateSettings({ startFreshOffer: false, tourExampleIds: [] });
      showToast({ tone: 'success', message: t('tour.end.cleared'), undo });
      window.location.assign(href('contacts'));
    } finally {
      setBusy(false);
    }
  }

  const hasSamples = counts.samples > 0;
  return {
    busy,
    clear,
    label: t(hasSamples ? 'samples.clear' : 'samples.clearExamples'),
    hint: hasSamples ? t('samples.clearHint', { count: counts.samples }) : t('samples.clearExamplesHint', { count: counts.examples }),
    strip: hasSamples ? t('samples.strip', { count: counts.samples }) : t('samples.stripExamples', { count: counts.examples }),
  };
}

/** The chip in the header, from 1280 px up (narrower headers have no room for it). */
export function ClearSamplesChip({ leftovers }: { leftovers: SampleLeftovers | null }) {
  if (!leftovers) return null;
  return (
    <button
      type="button"
      onClick={() => void leftovers.clear()}
      disabled={leftovers.busy}
      title={leftovers.hint}
      className="press hidden items-center gap-1.5 rounded-full border border-signal/60 px-2.5 py-1 text-xs font-medium whitespace-nowrap text-stone-900 hover:bg-signal/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600 disabled:opacity-50 xl:inline-flex"
    >
      <CloseIcon className="h-3 w-3" />
      {leftovers.label}
    </button>
  );
}

/** The same action below 1280 px, where the header has no room: a strip under it. */
export function ClearSamplesStrip({ leftovers }: { leftovers: SampleLeftovers | null }) {
  if (!leftovers) return null;
  return (
    <div className="border-b border-stone-200 bg-stone-50 xl:hidden">
      <div className={`${CONTAINER} flex items-center justify-between gap-3 py-2 text-sm`}>
        <p className="text-stone-700" title={leftovers.hint}>{leftovers.strip}</p>
        <button
          type="button"
          onClick={() => void leftovers.clear()}
          disabled={leftovers.busy}
          className="press inline-flex shrink-0 items-center gap-1.5 rounded-full border border-signal/60 px-2.5 py-1 text-xs font-medium text-stone-900 hover:bg-signal/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600 disabled:opacity-50"
        >
          <CloseIcon className="h-3 w-3" />
          {leftovers.label}
        </button>
      </div>
    </div>
  );
}
